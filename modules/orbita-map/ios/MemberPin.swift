import UIKit
import MapKit

struct Marker: Decodable {
  let id: String
  let name: String
  let lat: Double
  let lon: Double
  let photo: String?
  let avatar: String?
  let live: Bool?
  let speed: Double?
  let heading: Double?
  let glyph: String?
  let stay: String?
  let battery: Int?
  let selected: Bool?
  var coordinate: CLLocationCoordinate2D { CLLocationCoordinate2D(latitude:lat,longitude:lon) }
  var person: Bool { photo != nil }
}

final class MemberPin: UIControl {
  private let beam = CAGradientLayer()
  private var lastOffset: CGPoint?
  private var lastMode = -1
  private var gpsUpdate = false
  private let ring = UIView()
  private let face = UIImageView()
  private let tip = UIImageView(image: UIImage(systemName:"arrowtriangle.down.fill"))
  private let halo = UIView()
  private let charge = UIImageView()
  private let callout = UIView()
  private let pin = UIImageView(image: UIImage(systemName:"mappin.circle.fill"))
  private let message = UILabel()
  private let arrow = UIImageView(image: UIImage(systemName:"location.north.fill"))
  let leader = CAShapeLayer()
  private(set) var model: Marker
  private var previousMode = -1
  private var previousSide = 0
  private var active = false
  private let violet = UIColor(red:0.43,green:0.22,blue:0.94,alpha:1)
  private static let cache = NSCache<NSString,UIImage>()
  var picked: ((String)->Void)?

  init(_ item: Marker) {
    model = item
    super.init(frame:CGRect(x:0,y:0,width:68,height:68))
    accessibilityTraits = .button
    isAccessibilityElement = true
    accessibilityIdentifier = "atlas-" + item.id
    layer.shadowColor = UIColor.black.cgColor
    layer.shadowRadius = 6
    layer.shadowOffset = CGSize(width:0,height:3)
    layer.shadowOpacity = 0.28
    leader.strokeColor = UIColor.white.withAlphaComponent(0.86).cgColor
    leader.lineCap = .round
    leader.lineWidth = 2
    leader.fillColor = UIColor.clear.cgColor
    leader.actions = ["path":NSNull(),"hidden":NSNull()]
    beam.colors = [violet.withAlphaComponent(0.36).cgColor, violet.withAlphaComponent(0).cgColor]
    beam.bounds = CGRect(x:0,y:0,width:68,height:112)
    beam.anchorPoint = CGPoint(x:0.5,y:0)
    beam.position = CGPoint(x:34,y:68)
    beam.isHidden = true
    let cone = UIBezierPath()
    cone.move(to:CGPoint(x:34,y:0))
    cone.addLine(to:CGPoint(x:68,y:112))
    cone.addLine(to:CGPoint(x:0,y:112))
    cone.close()
    let mask = CAShapeLayer()
    mask.path = cone.cgPath
    beam.mask = mask
    layer.addSublayer(beam)
    for v in [halo,tip,ring,face,charge,callout,arrow] as [UIView] {
      v.isUserInteractionEnabled = false
      addSubview(v)
    }
    callout.addSubview(pin)
    callout.addSubview(message)
    callout.backgroundColor = .secondarySystemBackground
    callout.clipsToBounds = true
    callout.layer.cornerRadius = 12
    callout.layer.cornerCurve = .continuous
    pin.tintColor = violet
    pin.contentMode = .scaleAspectFit
    message.numberOfLines = 2
    message.font = .systemFont(ofSize:12,weight:.semibold)
    message.textColor = .label
    message.adjustsFontSizeToFitWidth = true
    message.minimumScaleFactor = 0.78
    face.clipsToBounds = true
    face.layer.cornerCurve = .continuous
    ring.layer.cornerCurve = .continuous
    charge.backgroundColor = .white
    charge.contentMode = .center
    charge.layer.cornerRadius = 9
    arrow.tintColor = violet
    arrow.contentMode = .scaleAspectFit
    arrow.backgroundColor = .white
    arrow.layer.cornerRadius = 9
    halo.backgroundColor = violet.withAlphaComponent(0.25)
    halo.layer.cornerRadius = 24
    halo.frame = CGRect(x:10,y:42,width:48,height:48)
    addTarget(self,action:#selector(choose),for:.touchUpInside)
    configure(item)
  }
  required init?(coder:NSCoder) { fatalError("Programmatic view") }
  @objc private func choose() { picked?(model.id) }

  override var isHighlighted: Bool {
    didSet {
      UIView.animate(withDuration:UIAccessibility.isReduceMotionEnabled ? 0 : 0.14,
        delay:0,options:[.allowUserInteraction,.beginFromCurrentState]) {
        self.transform = self.isHighlighted ? CGAffineTransform(scaleX:0.90,y:0.90) : .identity
      }
    }
  }
  override func point(inside point:CGPoint,with event:UIEvent?) -> Bool {
    let hit = ring.frame.insetBy(dx:-6,dy:-6)
    return hit.contains(point) || (callout.alpha > 0.5 && callout.frame.contains(point))
  }

  func configure(_ item: Marker) {
    gpsUpdate = item.live == true && (model.lat != item.lat || model.lon != item.lon)
    let needsPhoto = model.avatar != item.avatar || model.live != item.live || face.image == nil
    let wasActive = active
    model = item
    active = item.selected == true
    accessibilityLabel = item.person ? "Ver " + item.name : item.name
    accessibilityValue = item.stay
    let filenames = ["me":"bia","lia":"lia","leo":"leo","gui":"gui"]
    if item.live == true {
      if needsPhoto {
        face.image = UIImage(systemName:"person.fill",withConfiguration:UIImage.SymbolConfiguration(pointSize:21,weight:.medium))
        face.tintColor = .white
        face.contentMode = .center
        face.backgroundColor = violet
        if let file = item.avatar, file.range(of:"^avatar-[A-Za-z0-9-]+[.](jpg|jpeg|png|heic)$",options:.regularExpression) != nil,
           let dir = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask).first {
          let url = dir.appendingPathComponent(file)
          DispatchQueue.global(qos:.userInitiated).async { [weak self] in
            guard let image = UIImage(contentsOfFile:url.path),
                  let thumb = image.preparingThumbnail(of:CGSize(width:220,height:220)) else { return }
            DispatchQueue.main.async { [weak self] in
              guard let self, self.model.avatar == file else { return }
              self.face.contentMode = .scaleAspectFill
              self.face.image = thumb
            }
          }
        }
      }
    } else if let id = item.photo, let name = filenames[id] {
      let key = name as NSString
      if let existing = Self.cache.object(forKey:key) { face.image = existing }
      else if let path = Bundle.main.path(forResource:name,ofType:"jpg",inDirectory:"assets/assets"),
              let image = UIImage(contentsOfFile:path) {
        Self.cache.setObject(image,forKey:key)
        face.image = image
      }
      face.contentMode = .scaleAspectFill
      face.backgroundColor = .secondarySystemBackground
    } else {
      face.image = UIImage(systemName:item.glyph ?? "mappin",withConfiguration:UIImage.SymbolConfiguration(pointSize:19,weight:.semibold))
      face.contentMode = .center
      face.tintColor = .white
      face.backgroundColor = violet
    }
    let low = (item.battery ?? 100) <= 15
    charge.image = UIImage(systemName:low ? "battery.0percent" : "battery.75percent",
                          withConfiguration:UIImage.SymbolConfiguration(pointSize:13,weight:.bold))
    charge.tintColor = low ? .systemRed : .systemGreen
    let speed = max(0,item.speed ?? 0)
    pin.image = UIImage(systemName:speed > 1 ? "car.fill" : item.live == true ? "location.fill" : "mappin.circle.fill")
    message.text = speed > 1 ? "\(Int(speed.rounded())) km/h" : (item.live == true ? "Você\n" : "Está aqui há\n") + (item.stay ?? "")
    let heading = item.heading ?? 0
    beam.setAffineTransform(CGAffineTransform(rotationAngle:CGFloat(heading/180*Double.pi)+CGFloat.pi))
    if active != wasActive && !UIAccessibility.isReduceMotionEnabled {
      let pulse = CAKeyframeAnimation(keyPath:"transform.scale")
      pulse.values = active ? [0.88,1.09,1.0] : [1.06,0.96,1.0]
      pulse.duration = 0.36
      ring.layer.add(pulse,forKey:"focus")
    }
    ring.backgroundColor = active ? violet : .white
    tip.tintColor = ring.backgroundColor
    if !item.person { previousMode = -1 }
    if lastMode != (item.battery ?? -1) { previousSide = -1; lastMode = item.battery ?? -1 }
  }

  func place(center position:CGPoint, anchor:CGPoint, edge:Bool, showStay:Bool,
             alongLeft:Bool, clustered:Bool, moving:Bool, animate:Bool) {
    let mode = edge ? 0 : !model.person ? 1 : active ? 3 : clustered ? 4 : 2
    let side = edge || !model.person ? 0 : (showStay ? (alongLeft ? -1 : 1) : 2)
    beam.isHidden = edge || clustered || model.heading == nil || model.live != true
    let changed = previousMode != mode || side != previousSide
    let old = previousMode
    previousMode = mode
    previousSide = side
    let diameter: CGFloat = edge ? 33 : !model.person ? 38 : active ? 70 : clustered ? 45 : 58
    let radius = diameter/2
    let colorInset: CGFloat = active && !edge ? 3.5 : 2.7
    let body = CGRect(x:34-radius,y:34-radius,width:diameter,height:diameter)
    if changed {
      let update = {
        self.ring.frame = body
        self.ring.layer.cornerRadius = diameter * 0.45
        self.face.frame = body.insetBy(dx:colorInset,dy:colorInset)
        self.face.layer.cornerRadius = (diameter-2*colorInset) * 0.45
        self.tip.frame = CGRect(x:25,y:body.maxY-6,width:18,height:14)
        self.tip.alpha = edge || clustered || !self.model.person ? 0 : 1
        self.halo.alpha = self.active && !edge && self.model.person ? 1 : 0
        self.charge.frame = CGRect(x:body.minX-2,y:body.maxY-16,width:24,height:18)
        let low = (self.model.battery ?? 100) <= 15
        self.charge.alpha = !edge && self.model.battery != nil && (low || self.active) && self.model.person ? 1 : 0
        self.arrow.alpha = edge ? 1 : 0
        self.callout.frame = CGRect(x:side < 0 ? -68 : body.maxX-12,y:body.minY-13,
                                    width:side == 2 ? 27 : 112,height:side == 2 ? 26 : 40)
        self.pin.frame = CGRect(x:5,y:side == 2 ? 4 : 10,width:18,height:18)
        self.message.frame = CGRect(x:28,y:3,width:79,height:34)
        self.message.alpha = abs(side) == 1 ? 1 : 0
        self.callout.alpha = side != 0 && !clustered ? 1 : 0
      }
      if animate && old >= 0 && !UIAccessibility.isReduceMotionEnabled {
        UIView.animate(withDuration:0.34,delay:0,usingSpringWithDamping:0.84,initialSpringVelocity:0,
                       options:[.allowUserInteraction,.beginFromCurrentState],animations:update)
      } else { update() }
    }
    if edge {
      let angle = atan2(anchor.y-position.y,anchor.x-position.x)
      arrow.bounds = CGRect(x:0,y:0,width:18,height:18)
      arrow.center = CGPoint(x:34+cos(angle)*15,y:34+sin(angle)*15)
      arrow.transform = CGAffineTransform(rotationAngle:angle + .pi/2)
    }
    if !edge && (clustered || abs(anchor.x-position.x)>12 || abs(anchor.y-position.y)>52) {
      let path = UIBezierPath()
      path.move(to:anchor)
      path.addLine(to:position)
      leader.path = path.cgPath
      leader.isHidden = false
    } else { leader.isHidden = true }
    // Add only the visual displacement introduced by collision avoidance.
    // MapKit still owns the projected center every frame, even mid-spring.
    let offset = CGPoint(x:position.x-anchor.x,y:position.y-anchor.y)
    if let prior = lastOffset, animate && !UIAccessibility.isReduceMotionEnabled {
      let delta = CGPoint(x:prior.x-offset.x,y:prior.y-offset.y)
      let jump = hypot(delta.x,delta.y)
      let distance = hypot(position.x-center.x,position.y-center.y)
      if (gpsUpdate && !moving && !edge && distance > 1 && distance < 180) ||
         (!edge && old != 0 && jump > 16 && jump < 160 && distance > 10) {
        let spring = CASpringAnimation(keyPath:"position")
        spring.isAdditive = true
        spring.mass = 1
        spring.stiffness = 260
        spring.damping = 29
        let shown = layer.presentation()?.position ?? center
        spring.fromValue = NSValue(cgPoint:CGPoint(x:shown.x-position.x,y:shown.y-position.y))
        spring.toValue = NSValue(cgPoint:.zero)
        spring.duration = spring.settlingDuration
        layer.add(spring,forKey:"displacement")
      }
    }
    lastOffset = offset
    gpsUpdate = false
    center = position
  }
}
