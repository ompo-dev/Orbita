import UIKit
import MapKit

struct Marker: Decodable {
  let id: String
  let name: String
  let lat: Double
  let lon: Double
  let photo: String?
  let glyph: String?
  let stay: String?
  let battery: Int?
  let selected: Bool?
  var coordinate: CLLocationCoordinate2D { CLLocationCoordinate2D(latitude:lat,longitude:lon) }
  var person: Bool { photo != nil }
}

final class MemberPin: UIControl {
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
    for v in [halo,tip,ring,face,charge,callout,arrow] as [UIView] {
      v.isUserInteractionEnabled = false
      addSubview(v)
    }
    callout.addSubview(pin)
    callout.addSubview(message)
    callout.backgroundColor = .secondarySystemBackground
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
    let hit = ring.frame.insetBy(dx:-4,dy:-4)
    return hit.contains(point) || (!callout.isHidden && callout.frame.contains(point))
  }

  func configure(_ item: Marker) {
    model = item
    active = item.selected == true
    accessibilityLabel = item.person ? "Ver " + item.name : item.name
    accessibilityValue = item.stay
    let filenames = ["me":"bia","lia":"lia","leo":"leo","gui":"gui"]
    if let id = item.photo, let name = filenames[id] {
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
    message.text = "Está aqui há\n" + (item.stay ?? "")
    ring.backgroundColor = active ? violet : .white
    tip.tintColor = ring.backgroundColor
    if !item.person { previousMode = -1 }
    previousSide = -1
  }

  func place(center position:CGPoint, anchor:CGPoint, edge:Bool, showStay:Bool,
             alongLeft:Bool, clustered:Bool, moving:Bool, animate:Bool) {
    let mode = edge ? 0 : !model.person ? 1 : active ? 3 : clustered ? 4 : 2
    let side = edge || !model.person ? 0 : (showStay ? (alongLeft ? -1 : 1) : 2)
    let changed = previousMode != mode || side != previousSide
    let old = previousMode
    previousMode = mode
    previousSide = side
    let diameter: CGFloat = edge ? 37 : !model.person ? 38 : active ? 70 : clustered ? 45 : 58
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
        self.charge.alpha = !edge && (low || self.active) && self.model.person ? 1 : 0
        self.arrow.alpha = edge ? 1 : 0
        self.callout.frame = CGRect(x:side < 0 ? -68 : body.maxX-12,y:body.minY-13,
                                    width:side == 2 ? 27 : 112,height:side == 2 ? 26 : 40)
        self.pin.frame = CGRect(x:5,y:side == 2 ? 4 : 10,width:18,height:18)
        self.message.frame = CGRect(x:28,y:3,width:79,height:34)
        self.message.alpha = abs(side) == 1 ? 1 : 0
        self.callout.alpha = side != 0 && !clustered ? 1 : 0
      }
      callout.isHidden = side == 0 || clustered
      if animate && old != mode && !UIAccessibility.isReduceMotionEnabled {
        UIView.animate(withDuration:0.27,delay:0,usingSpringWithDamping:0.79,initialSpringVelocity:0,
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
    if changed && old >= 0 && !moving && animate && !UIAccessibility.isReduceMotionEnabled {
      UIView.animate(withDuration:0.25, delay:0, options:[.allowUserInteraction,.beginFromCurrentState]) {
        self.center = position
      }
    } else { center = position }
  }
}
