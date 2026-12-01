// Draws the app icon, the Android icon layers and the notification icon into assets/.
// Run from the repository root: swift tools/brand.swift
// Then run `npx expo prebuild` to copy them into the native projects.
//
// The icon is the top of the page in the app: the ribbon marker and the double rule.
// The colors are the light palette of src/theme.ts. Change the two files together.

import AppKit

let paper = color(0xF3ECDD)
let ink = color(0x1D1A16)
let red = color(0xB2261C)
let redDeep = color(0x8A1B14)
let white = color(0xFFFFFF)

func color(_ hex: Int) -> CGColor {
  CGColor(
    red: CGFloat((hex >> 16) & 0xFF) / 255,
    green: CGFloat((hex >> 8) & 0xFF) / 255,
    blue: CGFloat(hex & 0xFF) / 255,
    alpha: 1
  )
}

/// Makes a picture of `pixels` by `pixels`. The origin is at the top left.
func picture(pixels: Int, opaque: Bool, draw: (CGContext) -> Void) -> CGImage {
  let alpha: CGImageAlphaInfo = opaque ? .noneSkipLast : .premultipliedLast
  let context = CGContext(
    data: nil, width: pixels, height: pixels, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: alpha.rawValue
  )!
  context.translateBy(x: 0, y: CGFloat(pixels))
  context.scaleBy(x: 1, y: -1)
  draw(context)
  return context.makeImage()!
}

/// The ribbon: a band from `top` that ends in a notch. `fold` is the darker side, or nil for one color.
func drawRibbon(_ context: CGContext, x: CGFloat, top: CGFloat, width: CGFloat, length: CGFloat, fill: CGColor, fold: CGColor?) {
  let notch = width * 0.5
  let bottom = top + length
  context.setFillColor(fill)
  context.beginPath()
  context.move(to: CGPoint(x: x, y: top))
  context.addLine(to: CGPoint(x: x + width, y: top))
  context.addLine(to: CGPoint(x: x + width, y: bottom))
  context.addLine(to: CGPoint(x: x + width / 2, y: bottom - notch))
  context.addLine(to: CGPoint(x: x, y: bottom))
  context.closePath()
  context.fillPath()
  guard let fold else { return }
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

/// The mark on a 1024 pixel field: the ribbon and the double rule. `scale` makes it smaller around the center.
func drawMark(_ context: CGContext, pixels: Int, scale: CGFloat, ribbon: CGColor, fold: CGColor?, rule: CGColor, ribbonFromEdge: Bool) {
  let unit = CGFloat(pixels) / 1024
  context.saveGState()
  context.translateBy(x: CGFloat(pixels) / 2, y: CGFloat(pixels) / 2)
  context.scaleBy(x: unit * scale, y: unit * scale)
  context.translateBy(x: -512, y: -512)
  let top: CGFloat = ribbonFromEdge ? -2000 : 150
  drawRibbon(context, x: 214, top: top, width: 236, length: 640 - top, fill: ribbon, fold: fold)
  context.setFillColor(rule)
  context.fill(CGRect(x: 150, y: 742, width: 724, height: 46))
  context.fill(CGRect(x: 150, y: 816, width: 724, height: 14))
  context.restoreGState()
}

func write(_ image: CGImage, to path: String) {
  let url = URL(fileURLWithPath: path)
  try! FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  let data = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
  try! data.write(to: url)
}

// The icon for iOS and the stores.
write(
  picture(pixels: 1024, opaque: true) { context in
    context.setFillColor(paper)
    context.fill(CGRect(x: 0, y: 0, width: 1024, height: 1024))
    drawMark(context, pixels: 1024, scale: 1, ribbon: red, fold: redDeep, rule: ink, ribbonFromEdge: true)
  },
  to: "assets/icon.png")

// Android adaptive icon. The launcher shows the middle 66 percent of the layer.
write(
  picture(pixels: 1024, opaque: false) { context in
    drawMark(context, pixels: 1024, scale: 0.62, ribbon: red, fold: redDeep, rule: ink, ribbonFromEdge: true)
  },
  to: "assets/adaptive-foreground.png")
write(
  picture(pixels: 1024, opaque: false) { context in
    drawMark(context, pixels: 1024, scale: 0.62, ribbon: white, fold: nil, rule: white, ribbonFromEdge: true)
  },
  to: "assets/adaptive-monochrome.png")

// Android notification icon: white on a clear field.
write(
  picture(pixels: 96, opaque: false) { context in
    drawMark(context, pixels: 96, scale: 1.12, ribbon: white, fold: nil, rule: white, ribbonFromEdge: false)
  },
  to: "assets/notification-icon.png")

// The launch screen is the empty page. Expo needs a picture, so this one is clear.
write(picture(pixels: 8, opaque: false) { _ in }, to: "assets/splash.png")
