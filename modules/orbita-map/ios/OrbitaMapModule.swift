import ExpoModulesCore
import MapKit
import UIKit

public final class OrbitaMapModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OrbitaMap")
    #if targetEnvironment(simulator)
    Function("testScreen") { ProcessInfo.processInfo.environment["ORBITA_TEST_SCREEN"] ?? "" }
    #endif
    // Requested explicitly from a member's directions action. No location in logs.
    AsyncFunction("drivingRoute") { (points: [Double], promise: Promise) in
      guard points.count == 4 else { promise.resolve(nil); return }
      let origin = CLLocationCoordinate2D(latitude:points[0],longitude:points[1])
      let end = CLLocationCoordinate2D(latitude:points[2],longitude:points[3])
      guard CLLocationCoordinate2DIsValid(origin), CLLocationCoordinate2DIsValid(end) else {
        promise.resolve(nil); return
      }
      let req = MKDirections.Request()
      req.source = MKMapItem(placemark:MKPlacemark(coordinate:origin))
      req.destination = MKMapItem(placemark:MKPlacemark(coordinate:end))
      req.transportType = .automobile
      let service = MKDirections(request:req)
      service.calculate { [service] response, _ in
        _ = service
        guard let route = response?.routes.first, route.polyline.pointCount > 1 else {
          promise.resolve(nil); return
        }
        let line = route.polyline
        let pts = line.points()
        let path: [[Double]] = (0..<line.pointCount).map { i in
          let c = pts[i].coordinate
          return [c.longitude,c.latitude]
        }
        let value: [String:Any] = ["coordinates":path,"km":route.distance/1000,"minutes":max(1,Int(ceil(route.expectedTravelTime/60)))]
        promise.resolve(value)
      }
    }.runOnQueue(.main)
    View(OrbitaMapView.self) {
      Events("onAction")
      Prop("sceneJSON") { (view: OrbitaMapView, text: String) in view.configure(text) }
      Prop("command") { (view: OrbitaMapView, text: String) in view.command(text) }
      Prop("progress") { (view: OrbitaMapView, value: Double) in view.setProgress(value) }
    }
  }
}

private struct AtlasScene: Decodable {
  let key: String
  let mode: String
  let dark: Bool
  let labels: Bool
  let satellite: Bool
  let haptics: Bool
  let top: Double
  let bottom: Double
  let radius: Double
  let pins: [Marker]
  let path: [[Double]]
  let grid: String
}

final class OrbitaMapView: ExpoView, MKMapViewDelegate {
  let onAction = EventDispatcher()
  private let map = MKMapView()
  private let tracker = UIImageView(image:UIImage(systemName:"location.north.fill"))
  private var world: EarthView?
  private var scene: AtlasScene?
  private var markers = [String:MemberPin]()
  private var road: MKPolyline?
  // MapKit tiles scale during pinch. Project the road into screen points instead,
  // so both dash spacing and thickness stay constant across the whole gesture.
  private let ink = CAShapeLayer()
  private let roadView = UIView()
  private var lastProjection: [CGPoint] = []
  private var path = [CLLocationCoordinate2D]()
  private var lengths = [Double]()
  private var progress = 0.0
  private var needsFit = false
  private var started = false
  private var moving = false
  private var suppressWorld = false
  private var lastCommand = ""
  private var fallbackNotice = false
  private var locked = false
  private let threshold = MKMapRect.world.size.width * 0.12
  private var reduced: Bool { UIAccessibility.isReduceMotionEnabled }
  private var inset: CGFloat { CGFloat(scene?.top ?? 110) }
  private var lower: CGFloat { CGFloat(scene?.bottom ?? 75) }

  required init(appContext: AppContext? = nil) {
    super.init(appContext:appContext)
    clipsToBounds = true
    backgroundColor = .secondarySystemBackground
    map.isRotateEnabled = false
    map.isPitchEnabled = false
    map.showsCompass = false
    map.showsScale = false
    map.showsUserLocation = false
    map.delegate = self
    addSubview(map)
    roadView.isUserInteractionEnabled = false
    roadView.clipsToBounds = true
    ink.fillColor = nil
    ink.lineWidth = 4.5
    ink.lineCap = .round
    ink.lineJoin = .round
    ink.actions = ["path":NSNull(), "hidden":NSNull(), "strokeColor":NSNull(), "lineDashPattern":NSNull()]
    roadView.layer.addSublayer(ink)
    addSubview(roadView)
    tracker.backgroundColor = .white
    tracker.tintColor = .systemIndigo
    tracker.layer.cornerRadius = 17
    tracker.contentMode = .center
    tracker.bounds = CGRect(x:0,y:0,width:34,height:34)
    tracker.layer.shadowOpacity = 0.24
    tracker.layer.shadowRadius = 4
    tracker.isHidden = true
    addSubview(tracker)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard bounds.width > 0 && bounds.height > 0 else { return }
    map.frame = bounds
    roadView.frame = CGRect(x:0,y:0,width:bounds.width,height:max(0,bounds.height-28))
    ink.frame = roadView.bounds
    world?.frame = bounds
    if needsFit { fit() }
    positionPins()
  }

  private func emit(_ kind:String, id:String = "") {
    onAction(["kind":kind,"id":id])
  }

  private func motion(_ state:Bool) {
    guard moving != state else { return }
    moving = state
    emit(state ? "moving" : "settled")
    positionPins()
  }

  private func touch() {
    if scene?.haptics == true { UIImpactFeedbackGenerator(style:.soft).impactOccurred() }
  }

  func configure(_ text:String) {
    guard let next = try? JSONDecoder().decode(AtlasScene.self,from:Data(text.utf8)) else {
      emit("invalid")
      return
    }
    let previous = scene
    let reset = previous?.key != next.key
    scene = next
    overrideUserInterfaceStyle = next.dark ? .dark : .light
    if previous?.satellite != next.satellite || previous?.labels != next.labels {
      if next.satellite {
        if next.labels {
          map.preferredConfiguration = MKHybridMapConfiguration(elevationStyle:.flat)
        } else {
          map.preferredConfiguration = MKImageryMapConfiguration(elevationStyle:.flat)
        }
      } else {
        let config = MKStandardMapConfiguration(elevationStyle:.flat,emphasisStyle:.muted)
        config.pointOfInterestFilter = next.labels ? .includingAll : .excludingAll
        map.preferredConfiguration = config
      }
    }
    for key in Array(markers.keys) where !next.pins.contains(where:{ $0.id == key }) {
      if let old = markers.removeValue(forKey:key) {
        old.leader.removeFromSuperlayer()
        old.isUserInteractionEnabled = false
        UIView.animate(withDuration:reduced ? 0 : 0.17, animations:{
          old.alpha = 0
          old.transform = CGAffineTransform(scaleX:0.62,y:0.62)
        }, completion:{ _ in old.removeFromSuperview() })
      }
    }
    for item in next.pins {
      if let view = markers[item.id] { view.configure(item); continue }
      let view = MemberPin(item)
      view.picked = { [weak self] id in
        guard let self else { return }
        self.touch()
        self.emit("select",id:id)
      }
      markers[item.id] = view
      layer.insertSublayer(view.leader,below:tracker.layer)
      addSubview(view)
      if !reduced {
        view.alpha = 0
        view.transform = CGAffineTransform(scaleX:0.4,y:0.4)
        UIView.animate(withDuration:0.38,delay:0,usingSpringWithDamping:0.72,initialSpringVelocity:0,
          options:[.allowUserInteraction],animations:{ view.alpha = 1; view.transform = .identity })
      }
    }
    if reset || previous?.path != next.path || previous?.radius != next.radius || (next.radius > 0 && (previous?.pins.first?.lat != next.pins.first?.lat || previous?.pins.first?.lon != next.pins.first?.lon)) || previous?.dark != next.dark {
      updateRoute(next)
    }
    if reset {
      if world != nil { hideEarth(at:nil) }
      needsFit = true
    }
    setNeedsLayout()
  }

  private func updateRoute(_ next:AtlasScene) {
    map.removeOverlays(map.overlays)
    road = nil
    ink.path = nil
    lastProjection.removeAll()
    path = next.path.compactMap { point -> CLLocationCoordinate2D? in
      guard point.count == 2 else { return nil }
      let coord = CLLocationCoordinate2D(latitude:point[1],longitude:point[0])
      return CLLocationCoordinate2DIsValid(coord) ? coord : nil
    }
    lengths = [0]
    if path.count >= 2 {
      for i in 1..<path.count {
        let distance = MKMapPoint(path[i-1]).distance(to:MKMapPoint(path[i]))
        lengths.append((lengths.last ?? 0) + distance)
      }
      let line = MKPolyline(coordinates:path,count:path.count)
      road = line
      ink.strokeColor = (next.dark ?
        UIColor(red:1,green:0.4,blue:0.69,alpha:1) : UIColor(red:0.91,green:0.16,blue:0.49,alpha:0.96)).cgColor
      ink.lineDashPattern = next.mode == "route" ? [8,10] : nil
    }
    if next.radius > 0, let pin = next.pins.first {
      map.addOverlay(MKCircle(center:pin.coordinate,radius:next.radius),level:.aboveRoads)
    }
    setProgress(progress)
  }

  func mapView(_ mapView:MKMapView,rendererFor overlay:MKOverlay) -> MKOverlayRenderer {
    if let circle = overlay as? MKCircle {
      let renderer = MKCircleRenderer(circle:circle)
      renderer.fillColor = UIColor.systemIndigo.withAlphaComponent(0.17)
      renderer.strokeColor = UIColor.systemIndigo.withAlphaComponent(0.66)
      renderer.lineWidth = 1.5
      return renderer
    }
    return MKOverlayRenderer(overlay:overlay)
  }

  private func redrawRoad() {
    guard world == nil, let road, path.count > 1 else { return }
    // The map's edge padding changes the viewport. Use the same conversion as
    // the pins and playback cursor, never the nominal visibleMapRect origin.
    let first = map.convert(path[0],toPointTo:roadView)
    let final = map.convert(path[path.count-1],toPointTo:roadView)
    guard first.x.isFinite && first.y.isFinite && final.x.isFinite && final.y.isFinite else {
      ink.path = nil
      lastProjection.removeAll()
      return
    }
    let signature = [first,final,CGPoint(x:bounds.width,y:bounds.height)]
    guard signature != lastProjection else { return }
    lastProjection = signature
    let line = CGMutablePath()
    let frame = roadView.bounds.insetBy(dx:-8,dy:-8)
    var connects = false
    var last = first
    // At far zoom, skip subpixel detail before asking MapKit to project it.
    // Endpoints, intersections with the screen and turns retain their geometry.
    let points = road.points()
    let tolerance = 0.30 * map.visibleMapRect.size.width / max(1,Double(map.bounds.width))
    var previous = 0
    for i in 1..<path.count {
      if i < path.count-1 && abs(points[i].x-points[previous].x) < tolerance &&
                              abs(points[i].y-points[previous].y) < tolerance { continue }
      previous = i
      let pt = i == path.count-1 ? final : map.convert(path[i],toPointTo:roadView)
      guard pt.x.isFinite && pt.y.isFinite else { connects = false; continue }
      if max(last.x,pt.x) < frame.minX || min(last.x,pt.x) > frame.maxX ||
          max(last.y,pt.y) < frame.minY || min(last.y,pt.y) > frame.maxY {
        connects = false
      } else {
        if !connects { line.move(to:last) }
        line.addLine(to:pt)
        connects = true
      }
      last = pt
    }
    ink.path = line
  }

  private func fit() {
    guard let scene, map.bounds.width > 0, map.bounds.height > 0 else { return }
    needsFit = false
    let animated = started && !reduced
    started = true
    var box = MKMapRect.null
    if scene.mode == "route", let road { box = road.boundingMapRect }
    else {
      for m in scene.pins.prefix(scene.mode == "profile" ? 1 : scene.pins.count) {
        let p = MKMapPoint(m.coordinate)
        box = box.union(MKMapRect(x:p.x,y:p.y,width:1,height:1))
      }
    }
    if box.isNull {
      let p = MKMapPoint(CLLocationCoordinate2D(latitude:-30.005,longitude:-51.112))
      box = MKMapRect(x:p.x,y:p.y,width:1,height:1)
    }
    let meters = scene.mode == "profile" ? max(560.0,scene.radius*2.5) : scene.mode == "spot" ? max(640,scene.radius*2.4) : scene.mode == "route" ? 210 : 3200
    let pad = meters * MKMapPointsPerMeterAtLatitude(MKMapPoint(x:box.midX,y:box.midY).coordinate.latitude)
    box = box.insetBy(dx:-max(0,(pad-box.size.width)*0.5),dy:-max(0,(pad-box.size.height)*0.5))
    let available = bounds.height
    let padding = UIEdgeInsets(top:min(inset+78,available*0.45),left:min(bounds.width*0.18,54),
       bottom:min(lower+32,available*0.30),right:min(bounds.width*0.22,78))
    map.setVisibleMapRect(box,edgePadding:padding,animated:animated)
  }

  func command(_ input:String) {
    if input.isEmpty || lastCommand == input { return }
    lastCommand = input
    let value = input.split(separator:":").first.map(String.init)
    if value == "globe" {
      if world == nil { showEarth() } else { hideEarth(at:nil); needsFit = true; setNeedsLayout() }
      return
    }
    if value == "home" {
      if world != nil { hideEarth(at:nil) }
      needsFit = true
      setNeedsLayout()
      return
    }
    if let globe = world {
      if value == "in" { hideEarth(at:globe.centerCoordinate) }
      return
    }
    let rect = map.visibleMapRect
    let factor = value == "in" ? 0.45 : 2.5
    let w = rect.size.width * factor
    let h = rect.size.height * factor
    guard w >= 120 else { return }
    if w >= threshold { showEarth(); return }
    map.setVisibleMapRect(MKMapRect(x:rect.midX-w/2,y:rect.midY-h/2,width:w,height:h),animated:!reduced)
  }

  func setProgress(_ number:Double) {
    progress = min(1,max(0,number))
    guard scene?.mode == "route",world == nil, path.count > 1,let distance = lengths.last else {
      tracker.isHidden = true
      return
    }
    redrawRoad()
    let target = distance*progress
    let i = max(1,lengths.firstIndex(where:{ $0 >= target }) ?? (lengths.count-1))
    let part = (target-lengths[i-1])/max(0.001,lengths[i]-lengths[i-1])
    let a = roadView.convert(map.convert(path[i-1],toPointTo:roadView),to:self)
    let b = roadView.convert(map.convert(path[i],toPointTo:roadView),to:self)
    let point = CGPoint(x:a.x+(b.x-a.x)*CGFloat(part),y:a.y+(b.y-a.y)*CGFloat(part))
    guard point.x.isFinite && point.y.isFinite else { return }
    tracker.isHidden = false
    let heading = atan2(b.x-a.x,a.y-b.y)
    let apply = {
      self.tracker.center = point
      self.tracker.transform = CGAffineTransform(rotationAngle:heading)
    }
    if !moving && !reduced && progress > 0 {
      UIView.animate(withDuration:0.115,delay:0,options:[.curveLinear,.beginFromCurrentState],animations:apply)
    } else { apply() }
  }

  private func positionPins() {
    guard let scene, !locked, started, bounds.width > 0, bounds.height > 0 else { return }
    locked = true
    defer { locked = false }
    redrawRoad()
    setProgress(progress)
    let w = bounds.width, h = bounds.height
    let frame = CGRect(x:0,y:min(inset,h*0.38),width:w,height:max(90,h-min(inset,h*0.38)-min(lower,h*0.28)))
    var used = [CGPoint]()
    let pins = scene.pins.filter { $0.selected == true } + scene.pins.filter { $0.selected != true }
    let compact = world != nil || map.visibleMapRect.size.width > MKMapRect.world.size.width/420
    for (index,m) in pins.enumerated() {
      guard let v = markers[m.id] else { continue }
      let anchor = world?.projected(m.coordinate) ?? map.convert(m.coordinate,toPointTo:self)
      guard anchor.x.isFinite && anchor.y.isFinite else { v.isHidden = true; continue }
      let outside = !frame.contains(anchor)
      v.isHidden = outside && !m.person
      if v.isHidden { v.leader.isHidden = true; continue }
      // A continuous inset and lift keep the photo attached to its projected point
      // across the screen boundary. Avoid jumping to a discrete radial slot.
      func ramp(_ x: CGFloat) -> CGFloat {
        let u = max(0,min(1,x))
        return u*u*(3-2*u)
      }
      let depth = min(min(anchor.x,w-anchor.x),min(anchor.y-frame.minY,frame.maxY-anchor.y))
      let t: CGFloat = m.person ? ramp(depth/68) : 1
      let full: CGFloat = !m.person ? 23 : compact ? 25 : (m.selected == true ? 39 : 32)
      let gap: CGFloat = 21 + (full-21)*t
      let minY = min(h*0.65,frame.minY+gap)
      let maxY = max(minY,frame.maxY-gap)
      func clamp(_ p:CGPoint) -> CGPoint {
        let y = max(minY,min(p.y,maxY))
        let right = w-gap-62*ramp((y-frame.maxY+252)/60)
        let left = gap + (scene.mode == "family" ? 64*ramp((frame.minY+54-y)/44) : 0)
        return CGPoint(x:max(left,min(p.x,right)),y:y)
      }
      let lift: CGFloat = !m.person || compact ? 0 : (full+5)*t
      // Clamp along the nearest edge until a point is well off the map, then
      // blend in the bearing to the group's true position.
      var target = CGPoint(x:anchor.x,y:anchor.y-lift)
      if outside {
        let dx = anchor.x-frame.midX, dy = anchor.y-frame.midY
        let k = min(frame.width*0.5/max(0.01,abs(dx)),frame.height*0.5/max(0.01,abs(dy)))
        let base = clamp(anchor), weight = ramp(-depth/160)
        target = CGPoint(x:base.x+(frame.midX+k*dx-base.x)*weight,
                         y:base.y+(frame.midY+k*dy-base.y)*weight)
      }
      target = clamp(target)
      let distance:CGFloat = 44 + (compact ? 6 : 21)*t
      var best = target
      // Repel by the actual overlap, using the previous separation direction
      // for near-coincident points. A selected member always owns the anchor.
      for _ in 0..<3 {
        for (slot,other) in used.enumerated() {
          var dx = best.x-other.x, dy = best.y-other.y
          var d = hypot(dx,dy)
          if d >= distance { continue }
          if d < 8 {
            dx = v.center.x-other.x
            dy = v.center.y-other.y
            d = hypot(dx,dy)
            if d < 2 || d > distance*1.7 {
              let angle = CGFloat(index+slot)*2.40
              dx = cos(angle); dy = sin(angle); d = 1
            }
          }
          let candidate = clamp(CGPoint(x:other.x+dx/d*distance,y:other.y+dy/d*distance))
          if hypot(candidate.x-other.x,candidate.y-other.y) < distance*0.82 {
            let offsets = [CGPoint(x:0,y:distance),CGPoint(x:0,y:-distance),
                           CGPoint(x:distance,y:0),CGPoint(x:-distance,y:0)]
            let options = offsets.map { clamp(CGPoint(x:other.x+$0.x,y:other.y+$0.y)) }
            func score(_ q:CGPoint) -> CGFloat {
              let separation = used.reduce(distance) { min($0,hypot(q.x-$1.x,q.y-$1.y)) }
              return separation - 0.08*hypot(q.x-target.x,q.y-target.y) - 0.03*hypot(q.x-v.center.x,q.y-v.center.y)
            }
            best = options.max { score($0)<score($1) } ?? candidate
          } else { best = candidate }
        }
      }
      used.append(best)
      v.layer.zPosition = m.selected == true ? 30 : CGFloat(20-index)
      let stay = !moving && (m.selected == true || (index == 0 && !compact && scene.mode == "family")) && best.y > inset+40
      v.place(center:best,anchor:anchor,edge:outside,showStay:stay,alongLeft:best.x > w-142,
              clustered:compact && !outside,moving:moving,animate:!reduced)
    }
  }

  func mapView(_ mapView:MKMapView,regionWillChangeAnimated animated:Bool) {
    if started && world == nil { motion(true) }
  }
  func mapViewDidChangeVisibleRegion(_ mapView:MKMapView) {
    if world == nil { positionPins() }
  }
  func mapView(_ mapView:MKMapView,regionDidChangeAnimated animated:Bool) {
    guard started, world == nil else { return }
    motion(false)
    let size = mapView.visibleMapRect.size.width
    if size < threshold { suppressWorld = false }
    if !suppressWorld && size >= threshold && scene?.mode != "route" {
      showEarth()
    }
    positionPins()
  }
  func mapViewDidFinishRenderingMap(_ mapView:MKMapView,fullyRendered:Bool) {
    if fullyRendered && !moving && world == nil { positionPins() }
    if fullyRendered && fallbackNotice { fallbackNotice = false; emit("loaded") }
  }
  func mapViewDidFailLoadingMap(_ mapView:MKMapView,withError error:Error) {
    if !fallbackNotice { fallbackNotice = true; emit("offline") }
  }

  private func showEarth() {
    guard world == nil, let scene, started, !needsFit else { return }
    motion(false)
    let globe = EarthView(grid:scene.grid,center:map.centerCoordinate)
    globe.frame = bounds
    globe.didMove = { [weak self] in self?.positionPins() }
    globe.gesture = { [weak self] in self?.motion($0) }
    globe.returnToMap = { [weak self] center in self?.hideEarth(at:center) }
    world = globe
    insertSubview(globe,aboveSubview:roadView)
    globe.layoutIfNeeded()
    globe.alpha = 0
    globe.transform = reduced ? .identity : CGAffineTransform(scaleX:1.42,y:1.42)
    touch()
    emit("globe")
    UIView.animate(withDuration:reduced ? 0 : 0.46,delay:0,options:[.beginFromCurrentState,.curveEaseOut]) {
      globe.alpha = 1
      globe.transform = .identity
    }
    positionPins()
  }

  private func hideEarth(at coord:CLLocationCoordinate2D?) {
    guard let old = world else { return }
    world = nil
    suppressWorld = true
    old.isUserInteractionEnabled = false
    if let c = coord {
      map.setRegion(MKCoordinateRegion(center:c,latitudinalMeters:1350000,longitudinalMeters:1350000),animated:false)
    }
    emit("map")
    positionPins()
    UIView.animate(withDuration:reduced ? 0 : 0.32,animations:{
      old.alpha = 0
      if !self.reduced { old.transform = CGAffineTransform(scaleX:1.34,y:1.34) }
    },completion:{ _ in old.removeFromSuperview() })
  }
}
