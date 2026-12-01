// Makes the store images from the raw screens in AppStore/raw.
// Run from the repository root: swift AppStore/compose.swift
//
// The raw screens come from AppStore/capture.sh.

import AppKit
import CoreText

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let fontFolder = "node_modules/@expo-google-fonts"
for file in [
  "im-fell-dw-pica/400Regular/IMFellDWPica_400Regular.ttf",
  "im-fell-dw-pica/400Regular_Italic/IMFellDWPica_400Regular_Italic.ttf",
  "im-fell-dw-pica-sc/400Regular/IMFellDWPicaSC_400Regular.ttf",
] {
  CTFontManagerRegisterFontsForURL(root.appendingPathComponent("\(fontFolder)/\(file)") as CFURL, .process, nil)
}

func color(_ hex: Int, alpha: CGFloat = 1) -> CGColor {
  CGColor(
    srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
    green: CGFloat((hex >> 8) & 0xFF) / 255,
    blue: CGFloat(hex & 0xFF) / 255,
    alpha: alpha
  )
}

// The palette of src/theme.ts.
let paper = color(0xF3ECDD)
let ink = color(0x1D1A16)
let red = color(0xB2261C)
let redDeep = color(0x8A1B14)
let darkPaper = color(0x171411)
let darkInk = color(0xEBE3D2)
let darkRed = color(0xE0594C)
let darkRedDeep = color(0xB2382D)

func roman(_ size: CGFloat) -> CTFont { CTFontCreateWithName("IM_FELL_DW_Pica_Roman" as CFString, size, nil) }
func italic(_ size: CGFloat) -> CTFont { CTFontCreateWithName("IM_FELL_DW_Pica_Italic" as CFString, size, nil) }
func smallCaps(_ size: CGFloat) -> CTFont { CTFontCreateWithName("IM_FELL_DW_Pica_SC" as CFString, size, nil) }

func image(at path: String) -> CGImage? {
  NSImage(contentsOf: root.appendingPathComponent(path))?
    .cgImage(forProposedRect: nil, context: nil, hints: nil)
}

func width(of string: String, font: CTFont, kern: CGFloat = 0) -> CGFloat {
  let attributed = NSAttributedString(string: string, attributes: [.font: font, .kern: kern])
  return CGFloat(CTLineGetTypographicBounds(CTLineCreateWithAttributedString(attributed), nil, nil, nil))
}

func widthOf(_ string: String, size: CGFloat) -> CGFloat { width(of: string, font: roman(size)) }

/// A drawing surface with the origin at the top left.
final class Canvas {
  let size: CGSize
  let context: CGContext

  init(size: CGSize) {
    self.size = size
    context = CGContext(
      data: nil, width: Int(size.width), height: Int(size.height), bitsPerComponent: 8,
      bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
      bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
    )!
    context.interpolationQuality = .high
    // Flip the surface so that y grows down. Pictures and text are flipped back when drawn.
    context.translateBy(x: 0, y: size.height)
    context.scaleBy(x: 1, y: -1)
  }

  func fill(_ rect: CGRect, _ color: CGColor) {
    context.setFillColor(color)
    context.fill(rect)
  }

  func fill(rounded rect: CGRect, radius: CGFloat, _ color: CGColor) {
    context.setFillColor(color)
    context.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
    context.fillPath()
  }

  func draw(_ image: CGImage, in rect: CGRect) {
    context.saveGState()
    context.translateBy(x: rect.minX, y: rect.maxY)
    context.scaleBy(x: 1, y: -1)
    context.draw(image, in: CGRect(origin: .zero, size: rect.size))
    context.restoreGState()
  }

  /// Draws lines of text from `top` down. Returns the height that the lines use.
  /// With `initial`, the first letter of the first line has that color.
  @discardableResult
  func text(
    _ lines: [String], font: CTFont, color: CGColor, lineHeight: CGFloat, kern: CGFloat = 0,
    top: CGFloat, left: CGFloat, width: CGFloat? = nil, initial: CGColor? = nil
  ) -> CGFloat {
    for (index, string) in lines.enumerated() {
      let attributed = NSMutableAttributedString(string: string, attributes: [
        .font: font, .foregroundColor: NSColor(cgColor: color)!, .kern: kern,
      ])
      if index == 0, let initial {
        attributed.addAttribute(.foregroundColor, value: NSColor(cgColor: initial)!, range: NSRange(location: 0, length: 1))
      }
      let line = CTLineCreateWithAttributedString(attributed)
      let lineWidth = CGFloat(CTLineGetTypographicBounds(line, nil, nil, nil))
      let x = width.map { left + ($0 - lineWidth) / 2 } ?? left
      let baseline = top + CGFloat(index) * lineHeight + CTFontGetAscent(font)
      context.saveGState()
      context.translateBy(x: x, y: baseline)
      context.scaleBy(x: 1, y: -1)
      context.textPosition = .zero
      CTLineDraw(line, context)
      context.restoreGState()
    }
    return CGFloat(lines.count) * lineHeight
  }

  /// The ribbon marker of the app: a band from `top` that ends in a notch.
  func ribbon(x: CGFloat, top: CGFloat = 0, width: CGFloat, bottom: CGFloat, fill: CGColor, fold: CGColor) {
    let notch = width * 0.5
    context.setFillColor(fill)
    context.beginPath()
    context.move(to: CGPoint(x: x, y: top))
    context.addLine(to: CGPoint(x: x + width, y: top))
    context.addLine(to: CGPoint(x: x + width, y: bottom))
    context.addLine(to: CGPoint(x: x + width / 2, y: bottom - notch))
    context.addLine(to: CGPoint(x: x, y: bottom))
    context.closePath()
    context.fillPath()
    let edge = x + width * 0.72
    context.setFillColor(fold)
    context.beginPath()
    context.move(to: CGPoint(x: edge, y: top))
    context.addLine(to: CGPoint(x: x + width, y: top))
    context.addLine(to: CGPoint(x: x + width, y: bottom))
    context.addLine(to: CGPoint(x: edge, y: bottom - notch * 0.56))
    context.closePath()
    context.fillPath()
  }

  /// The double rule of the page head: a thick line and a thin line.
  func rule(left: CGFloat, top: CGFloat, width: CGFloat, weight: CGFloat, color: CGColor) {
    fill(CGRect(x: left, y: top, width: width, height: weight), color)
    fill(CGRect(x: left, y: top + weight * 2.2, width: width, height: max(weight * 0.3, 1)), color)
  }

  /// A phone with `screen` on it: a flat frame with a hard shadow.
  func phone(_ screen: CGImage, width: CGFloat, origin: CGPoint, rotation: CGFloat = 0, frame frameColor: CGColor, shadow: CGColor) {
    let height = width * CGFloat(screen.height) / CGFloat(screen.width)
    let body = CGRect(x: -width / 2, y: -height / 2, width: width, height: height)
    let radius = width * 0.125
    let border = width * 0.024

    context.saveGState()
    context.translateBy(x: origin.x + width / 2, y: origin.y + height / 2)
    context.rotate(by: rotation * .pi / 180)

    let frame = body.insetBy(dx: -border, dy: -border)
    fill(rounded: frame.offsetBy(dx: width * 0.045, dy: width * 0.045), radius: radius + border, shadow)
    fill(rounded: frame, radius: radius + border, frameColor)

    context.saveGState()
    context.addPath(CGPath(roundedRect: body, cornerWidth: radius, cornerHeight: radius, transform: nil))
    context.clip()
    draw(screen, in: body)
    context.restoreGState()

    // The island of the phone. A simulator picture does not always have it.
    let point = width / 402
    fill(
      rounded: CGRect(x: -62 * point, y: body.minY + 14 * point, width: 124 * point, height: 36 * point),
      radius: 18 * point, color(0x000000))
    context.restoreGState()
  }

  func write(to path: String, size target: CGSize? = nil) {
    var output = context.makeImage()!
    if let target, target != size {
      let scaled = CGContext(
        data: nil, width: Int(target.width), height: Int(target.height), bitsPerComponent: 8,
        bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
      )!
      scaled.interpolationQuality = .high
      scaled.draw(output, in: CGRect(origin: .zero, size: target))
      output = scaled.makeImage()!
    }
    let url = root.appendingPathComponent(path)
    try! FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    try! NSBitmapImageRep(cgImage: output).representation(using: .png, properties: [:])!.write(to: url)
    print("\(path) \(output.width)x\(output.height)")
  }
}

// MARK: - Screenshots

enum Field {
  case light
  case accent
  case night

  var background: CGColor { self == .light ? paper : self == .accent ? red : darkPaper }
  var text: CGColor { self == .light ? ink : self == .accent ? paper : darkInk }
  var initial: CGColor { self == .light ? red : self == .accent ? paper : darkRed }
  var ribbon: CGColor { self == .light ? red : self == .accent ? ink : darkRed }
  var ribbonFold: CGColor { self == .light ? redDeep : self == .accent ? color(0x000000) : darkRedDeep }
  var frame: CGColor { self == .night ? color(0x2A2520) : ink }
  var shadow: CGColor { self == .light ? ink : self == .accent ? redDeep : color(0x000000) }
}

struct Panel {
  let name: String
  let shot: String
  let field: Field
  /// The headline and the line under it, for each language.
  let text: [String: (headline: [String], subhead: [String])]
}

let panels = [
  Panel(name: "today", shot: "today", field: .light, text: [
    "en": (["A verse", "each morning"], ["One page. One verse.", "A ribbon marks today."]),
    "pt": (["Um versículo", "a cada manhã"], ["Uma página. Um versículo.", "A fita marca o dia de hoje."]),
    "es": (["Un versículo", "cada mañana"], ["Una página. Un versículo.", "La cinta marca el día de hoy."]),
  ]),
  Panel(name: "reminder", shot: "reminder", field: .accent, text: [
    "en": (["It comes", "to you"], ["The notification brings", "the verse itself."]),
    "pt": (["Ele vem", "até você"], ["A notificação traz", "o próprio versículo."]),
    "es": (["Llega", "a ti"], ["La notificación trae", "el versículo."]),
  ]),
  Panel(name: "turn", shot: "turn", field: .light, text: [
    "en": (["Turn", "the page"], ["Swipe for another verse.", "488 passages picked by hand."]),
    "pt": (["Vire", "a página"], ["Deslize para outro versículo.", "488 passagens escolhidas à mão."]),
    "es": (["Pasa", "la página"], ["Desliza para otro versículo.", "488 pasajes elegidos a mano."]),
  ]),
  Panel(name: "marked", shot: "marked", field: .light, text: [
    "en": (["Mark what", "you love"], ["Your verses,", "together in one list."]),
    "pt": (["Marque", "o que ama"], ["Seus versículos,", "juntos em uma lista."]),
    "es": (["Marca lo", "que amas"], ["Tus versículos,", "juntos en una lista."]),
  ]),
  Panel(name: "translation", shot: "translation", field: .accent, text: [
    "en": (["Your", "translation"], ["King James, Berean, Almeida,", "Reina-Valera and more."]),
    "pt": (["A sua", "tradução"], ["Almeida, Bíblia Portuguesa", "Mundial, King James e outras."]),
    "es": (["Tu", "traducción"], ["Reina-Valera, King James,", "Almeida y otras."]),
  ]),
  Panel(name: "dark", shot: "dark", field: .night, text: [
    "en": (["Day", "and night"], ["Light paper or dark paper,", "as your device is set."]),
    "pt": (["Dia", "e noite"], ["Papel claro ou papel escuro,", "como o seu aparelho."]),
    "es": (["Día", "y noche"], ["Papel claro o papel oscuro,", "como tu dispositivo."]),
  ]),
]

struct Store {
  let folder: String
  let size: CGSize
  /// The width of the phone and the size of the headline, as parts of the width of the image.
  let phoneWidth: CGFloat
  let headline: CGFloat
  /// Copies in the pixel sizes of other App Store Connect slots, by folder name.
  var copies: [String: CGSize] = [:]
}

// The folders and the sizes are the same as in the My Dream Book and Unit Converter repositories.
let stores = [
  Store(
    folder: "iphone", size: CGSize(width: 1320, height: 2868), phoneWidth: 0.7, headline: 0.15,
    copies: [
      "iphone-medium": CGSize(width: 1206, height: 2622),
      "iphone-face-id-large": CGSize(width: 1284, height: 2778),
    ]),
  // Google Play does not accept an image that is more than two times as high as it is wide.
  Store(folder: "google-play", size: CGSize(width: 1242, height: 2208), phoneWidth: 0.6, headline: 0.132),
]

for language in ["en", "pt", "es"] {
  for store in stores {
    for (index, panel) in panels.enumerated() {
      guard let shot = image(at: "AppStore/raw/\(language)/\(panel.shot).png"), let text = panel.text[language] else {
        print("missing raw screen \(language)/\(panel.shot)")
        continue
      }
      let canvas = Canvas(size: store.size)
      let (width, height) = (store.size.width, store.size.height)
      let field = panel.field
      canvas.fill(CGRect(origin: .zero, size: store.size), field.background)

      let margin = width * 0.085
      let ribbonWidth = width * 0.075
      canvas.ribbon(x: margin, width: ribbonWidth, bottom: height * 0.075, fill: field.ribbon, fold: field.ribbonFold)

      // The headline gets smaller when a line is too wide.
      var headlineSize = width * store.headline
      let widest = text.headline.map { widthOf($0, size: headlineSize) }.max()!
      headlineSize *= min(1, (width - margin * 2) / widest)
      var top = height * 0.092
      top += canvas.text(
        text.headline, font: roman(headlineSize), color: field.text, lineHeight: headlineSize * 1.04,
        top: top, left: margin, initial: field.initial)
      top += width * 0.045
      let subheadSize = width * 0.052
      top += canvas.text(
        text.subhead, font: italic(subheadSize), color: field.text.copy(alpha: 0.82)!,
        lineHeight: subheadSize * 1.3, top: top, left: margin)
      top += width * 0.04
      canvas.rule(left: margin, top: top, width: width - margin * 2, weight: width * 0.006, color: field.text)
      top += width * 0.075

      let phoneWidth = width * store.phoneWidth
      canvas.phone(
        shot, width: phoneWidth, origin: CGPoint(x: (width - phoneWidth) / 2, y: top),
        frame: field.frame, shadow: field.shadow)

      let file = String(format: "%02d-%@.png", index + 1, panel.name)
      canvas.write(to: "AppStore/screenshots/\(language)/\(store.folder)/\(file)")
      for (folder, size) in store.copies {
        canvas.write(to: "AppStore/screenshots/\(language)/\(folder)/\(file)", size: size)
      }
    }
  }
}

// MARK: - Artwork for the product page header and the search results

let icon = image(at: "assets/icon.png")
let title = ["A verse", "each morning"]
let name = "My Bible Verses"

func roundedIcon(_ canvas: Canvas, side: CGFloat, origin: CGPoint) {
  guard let icon else { return }
  let rect = CGRect(origin: origin, size: CGSize(width: side, height: side))
  canvas.context.saveGState()
  canvas.context.addPath(CGPath(roundedRect: rect, cornerWidth: side * 0.2237, cornerHeight: side * 0.2237, transform: nil))
  canvas.context.clip()
  canvas.draw(icon, in: rect)
  canvas.context.restoreGState()
}

/// Apple can crop everything outside `safe`. The title stays inside it.
func creative(_ file: String, size: CGSize, safe: CGRect, draw: (Canvas, CGRect) -> Void) {
  let canvas = Canvas(size: size)
  canvas.fill(CGRect(origin: .zero, size: size), paper)
  draw(canvas, safe)
  canvas.write(to: "AppStore/creative/\(file).png")

  // A copy with the safe area marked. It is for review only.
  canvas.context.setStrokeColor(CGColor(srgbRed: 0.1, green: 0.4, blue: 1, alpha: 1))
  canvas.context.setLineWidth(size.width * 0.002)
  canvas.context.setLineDash(phase: 0, lengths: [size.width * 0.008, size.width * 0.006])
  canvas.context.stroke(safe)
  canvas.write(
    to: "AppStore/creative/guides/\(file)-safe-area.png",
    size: CGSize(width: size.width / 4, height: size.height / 4))
}

/// The name, the title and the double rule in the middle of `area`.
func crest(_ canvas: Canvas, in area: CGRect, size: CGFloat) {
  let small = size * 0.26
  let lineHeight = size * 1.04
  let total = small * 1.9 + lineHeight * CGFloat(title.count) + size * 0.38
  var top = area.midY - total / 2
  canvas.text([name], font: smallCaps(small), color: red, lineHeight: small, kern: small * 0.12, top: top, left: area.minX, width: area.width)
  top += small * 1.9
  top += canvas.text(title, font: roman(size), color: ink, lineHeight: lineHeight, top: top, left: area.minX, width: area.width, initial: red)
  let ruleWidth = title.map { widthOf($0, size: size) }.max()!
  canvas.rule(left: area.midX - ruleWidth / 2, top: top + size * 0.24, width: ruleWidth, weight: size * 0.045, color: ink)
}

func sidePhones(_ canvas: Canvas, width: CGFloat, inset: CGFloat, top: CGFloat) {
  guard let left = image(at: "AppStore/raw/en/today.png"), let right = image(at: "AppStore/raw/en/marked.png") else { return }
  canvas.phone(left, width: width, origin: CGPoint(x: inset - width / 2, y: top), rotation: -7, frame: ink, shadow: red)
  canvas.phone(right, width: width, origin: CGPoint(x: canvas.size.width - inset - width / 2, y: top), rotation: 7, frame: ink, shadow: red)
}

creative("header", size: CGSize(width: 3840, height: 1646), safe: CGRect(x: 1097, y: 493, width: 1646, height: 661)) { canvas, safe in
  canvas.ribbon(x: safe.minX - 40, width: 150, bottom: 380, fill: red, fold: redDeep)
  sidePhones(canvas, width: 620, inset: 560, top: 260)
  crest(canvas, in: safe, size: 200)
}

creative("universal", size: CGSize(width: 5244, height: 2950), safe: CGRect(x: 1921, y: 660, width: 1402, height: 962)) { canvas, safe in
  canvas.ribbon(x: safe.minX, width: 170, bottom: 560, fill: red, fold: redDeep)
  sidePhones(canvas, width: 1000, inset: 900, top: 520)
  crest(canvas, in: safe, size: 215)
}

creative("search-results", size: CGSize(width: 3840, height: 2560), safe: CGRect(x: 836, y: 765, width: 2168, height: 1030)) { canvas, safe in
  canvas.ribbon(x: safe.minX + 60, width: 190, bottom: 720, fill: red, fold: redDeep)
  if let shot = image(at: "AppStore/raw/en/today.png") {
    canvas.phone(shot, width: 700, origin: CGPoint(x: safe.maxX - 740, y: 560), rotation: 5, frame: ink, shadow: red)
  }
  let size: CGFloat = 215
  var top = safe.minY + 150
  canvas.text([name], font: smallCaps(70), color: red, lineHeight: 70, kern: 8, top: top, left: safe.minX + 60)
  top += 130
  top += canvas.text(title, font: roman(size), color: ink, lineHeight: size * 1.04, top: top, left: safe.minX + 60, initial: red)
  canvas.rule(left: safe.minX + 60, top: top + 70, width: widthOf(title[1], size: size), weight: 11, color: ink)
}

// MARK: - Google Play

do {
  // Feature graphic.
  let canvas = Canvas(size: CGSize(width: 1024, height: 500))
  canvas.fill(CGRect(x: 0, y: 0, width: 1024, height: 500), paper)
  canvas.ribbon(x: 64, width: 46, bottom: 150, fill: red, fold: redDeep)
  if let shot = image(at: "AppStore/raw/en/today.png") {
    canvas.phone(shot, width: 200, origin: CGPoint(x: 740, y: 64), rotation: 5, frame: ink, shadow: red)
  }
  canvas.text([name], font: smallCaps(26), color: red, lineHeight: 26, kern: 3, top: 180, left: 64)
  let used = canvas.text(title, font: roman(96), color: ink, lineHeight: 100, top: 218, left: 62, initial: red)
  canvas.rule(left: 64, top: 218 + used + 30, width: widthOf(title[1], size: 96), weight: 5, color: ink)
  canvas.write(to: "AppStore/creative/google-play-feature.png")
}

if let icon {
  let canvas = Canvas(size: CGSize(width: 512, height: 512))
  canvas.draw(icon, in: CGRect(x: 0, y: 0, width: 512, height: 512))
  canvas.write(to: "AppStore/creative/google-play-icon.png")
}
