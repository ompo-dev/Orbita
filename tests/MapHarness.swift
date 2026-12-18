// Appended to the native view in the isolated simulator test only.
// The complete Release build uses the Expo bridge and its real event dispatcher.
import Foundation

@main
final class Harness: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  let atlas = OrbitaMapView(appContext:nil)
  let screen = UIViewController()
  private func load(_ index:Int) {
    let url = Bundle.main.url(forResource: "case" + String(index),withExtension:"json")!
    atlas.configure(try! String(contentsOf:url,encoding:.utf8))
    atlas.layoutIfNeeded()
  }
  private func snapshot(_ key:String) {
    let renderer = UIGraphicsImageRenderer(bounds:atlas.bounds)
    let image = renderer.pngData { _ in
      atlas.drawHierarchy(in:atlas.bounds,afterScreenUpdates:true)
    }
    try! image.write(to:URL(fileURLWithPath:NSHomeDirectory()+"/Documents/"+key+".png"))
    print("SAVED",key)
  }
  private func after(_ seconds:Double,_ task:@escaping () -> Void) {
    DispatchQueue.main.asyncAfter(deadline:.now()+seconds,execute:task)
  }

  func application(_ application:UIApplication,didFinishLaunchingWithOptions options:[UIApplication.LaunchOptionsKey:Any]?) -> Bool {
    window = UIWindow(frame:UIScreen.main.bounds)
    window?.rootViewController = screen
    window?.makeKeyAndVisible()
    screen.view.layoutIfNeeded()
    screen.view.backgroundColor = .systemGray6
    atlas.frame = CGRect(x:0,y:0,width:screen.view.bounds.width,height:screen.view.bounds.height*0.61)
    screen.view.addSubview(atlas)
    load(0)
    after(3) { self.family() }
    return true
  }

  func family() {
    snapshot("family")
    atlas.verifyFamily()
    load(1)
    after(3) { self.person() }
  }

  func person() {
    snapshot("person")
    atlas.verifyEdgeSelection()
    load(2)
    after(3) { self.road() }
  }

  func road() {
    atlas.setProgress(0.45)
    snapshot("route")
    atlas.verifyRoad()
    atlas.command("in:1")
    after(2) {
      self.snapshot("street")
      self.atlas.verifyRoad()
      self.load(0)
      self.after(2) {
        self.atlas.simulateZoomOut()
        self.after(3) { self.globe() }
      }
    }
  }

  func globe() {
    snapshot("globe")
    atlas.verifyGlobe()
    atlas.command("home:2")
    after(2) {
      self.atlas.verifyFamily()
      self.snapshot("restored")
      try! "PASS".write(toFile:NSHomeDirectory()+"/Documents/finished",atomically:true,encoding:.utf8)
      print("PASS")
    }
  }
}

extension OrbitaMapView {
  func verifyFamily() {
    precondition(scene?.mode == "family" && markers.count==3 && world == nil)
    precondition((markers["p:lia"]?.isHidden ?? true)==false)
    for pin in markers.values {
      precondition(bounds.contains(pin.center))
      precondition(pin.subviews.compactMap { $0 as? UIImageView }.contains { $0.image != nil && $0.contentMode == .scaleAspectFill })
    }
  }
  func verifyEdgeSelection() {
    let pin = markers["p:leo"]!
    precondition(!map.visibleMapRect.contains(MKMapPoint(pin.model.coordinate)))
    precondition(!pin.isHidden && bounds.contains(pin.center))
    precondition(hitTest(pin.center,with:nil) === pin)
    pin.sendActions(for:.touchUpInside)
    precondition(onAction.selected=="p:leo")
    print("EDGE",pin.center)
  }
  func verifyRoad() {
    precondition(scene?.mode=="route" && path.count>150 && !tracker.isHidden)
    precondition(ink.lineWidth==4.5 && ink.lineDashPattern?.count==2)
    precondition(ink.path != nil && !ink.path!.isEmpty)
    let hit = ink.path!.copy(strokingWithWidth:14,lineCap:.round,lineJoin:.round,miterLimit:2)
    if bounds.contains(tracker.center) { precondition(hit.contains(tracker.center)) }
    print("ROUTE",map.visibleMapRect.size.width,ink.lineWidth,path.count)
  }
  func simulateZoomOut() {
    let center = map.centerCoordinate
    map.setRegion(MKCoordinateRegion(center:center,span:MKCoordinateSpan(latitudeDelta:52,longitudeDelta:59)),animated:false)
  }
  func verifyGlobe() {
    let earth = world!
    let p = earth.projected(earth.centerCoordinate)
    precondition(abs(p.x - bounds.midX)<0.01 && abs(p.y-bounds.midY)<0.01)
    for pin in markers.values { precondition(!pin.isHidden && bounds.contains(pin.center)) }
    print("GLOBE",p)
  }
}
