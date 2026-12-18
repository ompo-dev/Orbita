import UIKit
import MapKit
import SceneKit

// Each facet has its own constant color. The same geographic frame is used
// for the mesh and the projected member positions (positive Z faces the camera).
private enum EarthMesh {
  static func make(_ cells: [UInt8]) -> SCNGeometry {
    let palette: [[Float]] = [
      [0.025,0.155,0.43], [0.065,0.48,0.68], [0.91,0.77,0.43],
      [0.245,0.53,0.17], [0.95,0.62,0.22], [0.91,0.97,1.0]
    ]
    var vertices = [SCNVector3]()
    var colors = [Float]()
    vertices.reserveCapacity(97200)
    colors.reserveCapacity(388800)
    let step = Float.pi / 90
    func point(_ x: Int, _ y: Int) -> SCNVector3 {
      let lat = Float.pi/2 - Float(y)*step
      let lon = Float(x)*step - Float.pi
      return SCNVector3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon))
    }
    func face(_ a: SCNVector3, _ b: SCNVector3, _ c: SCNVector3, _ color: [Float], _ shade: Float) {
      for v in [a,b,c] {
        vertices.append(v)
        colors.append(min(1, color[0]*shade))
        colors.append(min(1, color[1]*shade))
        colors.append(min(1, color[2]*shade))
        colors.append(1)
      }
    }
    for y in 0..<90 {
      for x in 0..<180 {
        let i = y*180+x
        let kind = cells.count == 16200 ? Int(cells[i])-48 : 0
        let color = palette[max(0,min(5,kind))]
        let light = Float(0.88) + Float((i*9973+x*y*23)%21)/100
        let a=point(x,y), b=point(x+1,y), c=point(x,y+1), d=point(x+1,y+1)
        face(a,c,b,color,light)
        face(b,c,d,color,light+0.07)
      }
    }
    // Small relief features share the main geometry and draw call. Orient each
    // ring in the local tangent plane, so the silhouettes follow the horizon.
    func feature(_ latitude:Float, _ longitude:Float, _ height:Float, _ size:Float, _ mountain:Bool) {
      let phi = latitude*Float.pi/180
      let lam = longitude*Float.pi/180
      let n = SCNVector3(cos(phi)*sin(lam),sin(phi),cos(phi)*cos(lam))
      let east = SCNVector3(cos(lam),0,-sin(lam))
      let north = SCNVector3(-sin(phi)*sin(lam),cos(phi),-sin(phi)*cos(lam))
      func vertex(_ angle:Float, _ r:Float, _ z:Float) -> SCNVector3 {
        let u = r*cos(angle), v = r*sin(angle), a = 1+z
        return SCNVector3(a*n.x+u*east.x+v*north.x,
                          a*n.y+u*east.y+v*north.y,
                          a*n.z+u*east.z+v*north.z)
      }
      let base:[Float] = mountain ? [0.38,0.36,0.48] : [0.026,0.21,0.09]
      let cap:[Float] = mountain ? [0.97,0.98,1] : [0.06,0.41,0.13]
      let tip = vertex(0,0,height)
      for i in 0..<6 {
        let a = Float(i)*Float.pi/3, b = Float(i+1)*Float.pi/3
        let l = vertex(a,size,-0.002), r = vertex(b,size,-0.002)
        let m = vertex(a,size*0.56,height*0.56), p = vertex(b,size*0.56,height*0.56)
        let shade = 0.70 + Float((i*3)%7)*0.055
        face(l,r,m,base,shade)
        face(m,r,p,base,shade+0.08)
        face(m,p,tip,cap,shade+0.15)
      }
    }
    let ranges:[(Float,Float)] = [(55,-126),(49,-119),(41,-110),(37,-106),(26,-105),
      (17,-96),(7,-74),(1,-78),(-5,-78),(-11,-75),(-15,-71),(-18,-67),(-22,-68),
      (-26,-69),(-31,-70),(-36,-71),(-42,-72),(-47,-72),(32,-5),(4,37),(44,7),
      (46,11),(34,73),(31,80),(29,85),(28,91),(30,96),(48,88),(-44,170)]
    for (i, ll) in ranges.enumerated() {
      feature(ll.0,ll.1,0.044+Float(i%3)*0.009,0.036+Float(i%2)*0.007,true)
    }
    if cells.count == 16200 {
      for y in stride(from:12,to:66,by:4) {
        for x in stride(from:(y%3)+2,to:177,by:5) {
          let i = y*180+x
          guard cells[i]==51 && cells[i-1]==51 && cells[i+1]==51 else { continue }
          feature(89-Float(y*2),Float(x*2)-179,0.03+Float(i%4)*0.006,0.021,false)
          if i%3==0 { feature(87-Float(y*2),Float(x*2)-177,0.029,0.016,false) }
        }
      }
    }
    let pos = SCNGeometrySource(vertices: vertices)
    let normal = SCNGeometrySource(normals: vertices)
    let bytes = colors.withUnsafeBufferPointer { Data(buffer: $0) }
    let tint = SCNGeometrySource(data: bytes, semantic: .color, vectorCount: vertices.count,
      usesFloatComponents: true, componentsPerVector: 4, bytesPerComponent: 4, dataOffset: 0, dataStride: 16)
    let triangles = SCNGeometryElement(indices: (0..<vertices.count).map { Int32($0) }, primitiveType: .triangles)
    let mesh = SCNGeometry(sources: [pos,normal,tint], elements: [triangles])
    let material = SCNMaterial()
    material.lightingModel = .lambert
    material.diffuse.contents = UIColor.white
    material.isDoubleSided = true
    mesh.materials = [material]
    return mesh
  }
}

private final class SkyView: UIView {
  var radius: CGFloat = 0
  override func draw(_ rect: CGRect) {
    guard let ctx = UIGraphicsGetCurrentContext() else { return }
    let origin = CGPoint(x:bounds.midX,y:bounds.midY)
    let colors = [UIColor(red:0.24,green:0.66,blue:1,alpha:0.95).cgColor,
                  UIColor(red:0.08,green:0.2,blue:0.45,alpha:0.6).cgColor,
                  UIColor(red:0.012,green:0.021,blue:0.07,alpha:1).cgColor]
    if let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray,
                                 locations: [0,0.21,1]) {
      ctx.drawRadialGradient(gradient,startCenter:origin,startRadius:radius*0.98,
                            endCenter:origin,endRadius:radius*1.38,options:[.drawsAfterEndLocation])
    }
    for i in 0..<390 {
      let x = CGFloat((i*97+i*i*13)%1009)/1009*bounds.width
      let y = CGFloat((i*71+i*i*59)%1021)/1021*bounds.height
      let size = CGFloat(i%4+1)*0.48
      ctx.setFillColor(UIColor.white.withAlphaComponent(0.26+CGFloat(i%8)*0.085).cgColor)
      ctx.fillEllipse(in:CGRect(x:x,y:y,width:size,height:size))
    }
  }
}

final class EarthView: UIView {
  private let sky = SkyView()
  private let surface = SCNView(frame:.zero)
  private let tilt = SCNNode()
  private let earth = SCNNode()
  private let eye = SCNNode()
  private var sizeFactor: CGFloat = 1
  private var radius: CGFloat = 1
  private var lastScale: CGFloat = 1
  private(set) var centerCoordinate: CLLocationCoordinate2D
  var didMove: (() -> Void)?
  var gesture: ((Bool) -> Void)?
  var returnToMap: ((CLLocationCoordinate2D) -> Void)?

  init(grid: String, center: CLLocationCoordinate2D) {
    centerCoordinate = center
    super.init(frame:.zero)
    isOpaque = true
    backgroundColor = UIColor(red:0.012,green:0.021,blue:0.07,alpha:1)
    sky.backgroundColor = .clear
    sky.isUserInteractionEnabled = false
    addSubview(sky)
    surface.backgroundColor = .clear
    surface.isOpaque = false
    surface.isUserInteractionEnabled = false
    surface.antialiasingMode = .multisampling2X
    addSubview(surface)
    let scene = SCNScene()
    scene.background.contents = UIColor.clear
    let camera = SCNCamera()
    camera.usesOrthographicProjection = true
    camera.zNear = 0.01
    camera.zFar = 40
    eye.camera = camera
    eye.position = SCNVector3(0,0,5)
    scene.rootNode.addChildNode(eye)
    earth.geometry = EarthMesh.make(Array(grid.utf8))
    scene.rootNode.addChildNode(tilt)
    tilt.addChildNode(earth)
    let sun = SCNNode()
    sun.light = SCNLight()
    sun.light?.type = .omni
    sun.light?.intensity = 800
    sun.position = SCNVector3(-3,6,7)
    scene.rootNode.addChildNode(sun)
    let ambient = SCNNode()
    ambient.light = SCNLight()
    ambient.light?.type = .ambient
    ambient.light?.intensity = 520
    scene.rootNode.addChildNode(ambient)
    surface.scene = scene
    surface.pointOfView = eye
    let pan = UIPanGestureRecognizer(target:self,action:#selector(drag(_:)))
    pan.maximumNumberOfTouches = 1
    addGestureRecognizer(pan)
    addGestureRecognizer(UIPinchGestureRecognizer(target:self,action:#selector(pinch(_:))))
    let doubleTap = UITapGestureRecognizer(target:self, action:#selector(dive))
    doubleTap.numberOfTapsRequired = 2
    addGestureRecognizer(doubleTap)
    rotate()
  }

  required init?(coder: NSCoder) { fatalError("Programmatic view") }

  override func layoutSubviews() {
    super.layoutSubviews()
    sky.frame = bounds
    surface.frame = bounds
    adjustSize()
  }

  private func adjustSize() {
    guard bounds.width > 0, bounds.height > 0 else { return }
    radius = min(bounds.width,bounds.height) * 0.44 * sizeFactor
    eye.camera?.orthographicScale = Double(bounds.height / (2*radius))
    sky.radius = radius
    sky.setNeedsDisplay()
    surface.setNeedsDisplay()
  }

  private func rotate() {
    SCNTransaction.begin()
    SCNTransaction.disableActions = true
    earth.eulerAngles.y = -Float(centerCoordinate.longitude * .pi/180)
    tilt.eulerAngles.x = Float(centerCoordinate.latitude * .pi/180)
    SCNTransaction.commit()
    surface.setNeedsDisplay()
  }

  func projected(_ coordinate: CLLocationCoordinate2D) -> CGPoint {
    let phi = coordinate.latitude * .pi/180
    let d = (coordinate.longitude-centerCoordinate.longitude) * .pi/180
    let c = centerCoordinate.latitude * .pi/180
    let dx = cos(phi)*sin(d)
    let dy = cos(c)*sin(phi)-sin(c)*cos(phi)*cos(d)
    let visible = sin(c)*sin(phi)+cos(c)*cos(phi)*cos(d) >= 0
    let r = visible ? radius : bounds.height*3/max(CGFloat(hypot(dx,dy)),0.0001)
    return CGPoint(x:bounds.midX+CGFloat(dx)*r,y:bounds.midY-CGFloat(dy)*r)
  }

  @objc private func drag(_ gr: UIPanGestureRecognizer) {
    if gr.state == .began { gesture?(true) }
    let v = gr.translation(in:self)
    gr.setTranslation(.zero,in:self)
    let scale = 58.0 / Double(max(1,radius))
    let lon = centerCoordinate.longitude-Double(v.x)*scale
    centerCoordinate.longitude = (lon+540).truncatingRemainder(dividingBy:360)-180
    centerCoordinate.latitude = max(-83,min(83,centerCoordinate.latitude+Double(v.y)*scale))
    rotate()
    didMove?()
    if gr.state == .ended || gr.state == .cancelled { gesture?(false) }
  }

  @objc private func pinch(_ gr: UIPinchGestureRecognizer) {
    if gr.state == .began { lastScale = sizeFactor; gesture?(true) }
    let target = lastScale * gr.scale
    sizeFactor = min(1.64,max(0.64,target))
    adjustSize()
    didMove?()
    if gr.state == .ended || gr.state == .cancelled {
      gesture?(false)
      if target > 1.54 && gr.state == .ended { dive() }
    }
  }

  @objc private func dive() { returnToMap?(centerCoordinate) }
}
