// Puts a caption above captured App Store screenshots, in every language the shots have a caption for.
//
// Usage: swiftc -O scripts/store/frame-screenshots.swift -o <tool> && <tool> <apps/<id>/store> [<raw folder>]
//
// Reads shots.json (captions by language), frame.json (background, text and accent colours) and the captures of
// capture-screenshots.mjs in <raw>/<language>/<display type>/. English goes to screenshots/<display type>/, every
// other language to localized/<language>/<display type>/. The system lays out the text, so Arabic, Hebrew, Hindi and
// Thai are shaped correctly. The capture itself is only scaled and rounded, never edited.
import AppKit

struct Shot: Decodable { let name: String; let caption: [String: String] }
struct Frame: Decodable { let background: String; let text: String; let accent: String }

func fail(_ message: String) -> Never { FileHandle.standardError.write(Data("FAIL \(message)\n".utf8)); exit(1) }

func color(_ hex: String) -> NSColor {
  guard let v = UInt32(hex.dropFirst(), radix: 16) else { fail("bad colour \(hex)") }
  return NSColor(srgbRed: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
}

func caption(_ text: String, size: CGFloat, color: NSColor, language: String) -> NSAttributedString {
  let style = NSMutableParagraphStyle()
  style.alignment = .center
  style.lineBreakStrategy = [.pushOut, .hangulWordPriority]
  style.baseWritingDirection = NSLocale.characterDirection(forLanguage: language) == .rightToLeft ? .rightToLeft : .leftToRight
  return NSAttributedString(string: text, attributes: [
    .font: NSFont.systemFont(ofSize: size, weight: .bold), .foregroundColor: color, .paragraphStyle: style,
    NSAttributedString.Key(kCTLanguageAttributeName as String): language,
  ])
}

/// The caption's height at this width, and whether it takes two lines at most without splitting a word.
func measure(_ text: NSAttributedString, width: CGFloat, size: CGFloat) -> (height: CGFloat, fits: Bool) {
  let box = text.boundingRect(with: NSSize(width: width, height: .greatestFiniteMagnitude), options: [.usesLineFragmentOrigin, .usesFontLeading])
  let longest = text.string.split(separator: " ").map { NSAttributedString(string: String($0), attributes: text.attributes(at: 0, effectiveRange: nil)).size().width }.max() ?? 0
  return (ceil(box.height), box.height < size * 3.1 && (longest <= width || !text.string.contains(" ")))
}

/// The narrowest width that keeps the line count, so a two-line caption has two lines of similar length.
func balanced(_ text: NSAttributedString, width: CGFloat, size: CGFloat) -> CGFloat {
  let full = measure(text, width: width, size: size)
  var best = width
  var trial = width
  while trial > width * 0.5 {
    trial -= width * 0.02
    let m = measure(text, width: trial, size: size)
    if m.height > full.height || !m.fits { break }
    best = trial
  }
  return best
}

func render(raw: URL, to out: URL, text: String, language: String, size: CGFloat, frame: Frame) {
  guard let source = NSBitmapImageRep(data: (try? Data(contentsOf: raw)) ?? Data())?.cgImage else { fail("cannot read \(raw.path)") }
  let (w, h) = (CGFloat(source.width), CGFloat(source.height))
  guard let space = CGColorSpace(name: CGColorSpace.sRGB),
    let ctx = CGContext(data: nil, width: source.width, height: source.height, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
  else { fail("no drawing context") }
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  color(frame.background).setFill()
  NSRect(x: 0, y: 0, width: w, height: h).fill()

  let line = caption(text, size: size, color: color(frame.text), language: language)
  let width = balanced(line, width: w * 0.86, size: size)
  let height = measure(line, width: width, size: size).height
  let (top, band) = (h * 0.045, size * 2.6)
  line.draw(with: NSRect(x: (w - width) / 2, y: h - top - (band + height) / 2, width: width, height: height), options: [.usesLineFragmentOrigin, .usesFontLeading])
  let rule = NSRect(x: w * 0.44, y: h - top - band - h * 0.012, width: w * 0.12, height: max(6, w / 160))
  color(frame.accent).setFill()
  NSBezierPath(roundedRect: rule, xRadius: rule.height / 2, yRadius: rule.height / 2).fill()

  // The device picture runs off the bottom edge, so the interface stays large enough to read in the store.
  let shotW = w * 0.86
  let shotH = shotW * h / w
  let rect = NSRect(x: (w - shotW) / 2, y: rule.minY - h * 0.022 - shotH, width: shotW, height: shotH)
  let radius = shotW * (h > w * 2 ? 0.11 : 0.035)
  let edge = NSBezierPath(roundedRect: rect.insetBy(dx: -w * 0.008, dy: -w * 0.008), xRadius: radius + w * 0.008, yRadius: radius + w * 0.008)
  color(frame.accent).withAlphaComponent(0.35).setFill()
  edge.fill()
  NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius).addClip()
  ctx.interpolationQuality = .high
  ctx.draw(source, in: rect)

  guard let image = ctx.makeImage(), let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else { fail("cannot encode \(out.path)") }
  do {
    try FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
    try png.write(to: out)
  } catch { fail("\(error.localizedDescription)") }
}

guard CommandLine.arguments.count > 1 else { fail("usage: frame-screenshots <store folder> [<raw folder>]") }
let store = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let rawRoot = CommandLine.arguments.count > 2 ? URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true) : store.appendingPathComponent("raw")
func json<T: Decodable>(_ name: String) -> T {
  do { return try JSONDecoder().decode(T.self, from: Data(contentsOf: store.appendingPathComponent(name))) } catch { fail("\(name): \(error)") }
}
let shots: [Shot] = json("shots.json")
let frame: Frame = json("frame.json")
let files = FileManager.default
var count = 0
for language in ((try? files.contentsOfDirectory(atPath: rawRoot.path)) ?? []).sorted() where !language.hasPrefix(".") {
  for type in ((try? files.contentsOfDirectory(atPath: rawRoot.appendingPathComponent(language).path)) ?? []).sorted() where !type.hasPrefix(".") {
    let folder = rawRoot.appendingPathComponent("\(language)/\(type)")
    let out = store.appendingPathComponent(language == "en" ? "screenshots/\(type)" : "localized/\(language)/\(type)")
    let found = shots.filter { files.fileExists(atPath: folder.appendingPathComponent("\($0.name).png").path) }
    guard let first = found.first, let probe = NSBitmapImageRep(data: (try? Data(contentsOf: folder.appendingPathComponent("\(first.name).png"))) ?? Data()) else { continue }
    // One caption size per language and device: the largest at which every caption fits.
    let w = CGFloat(probe.pixelsWide)
    var size = w * (probe.pixelsHigh > probe.pixelsWide * 2 ? 0.078 : 0.062)
    let texts = found.map { shot -> String in
      guard let text = shot.caption[language] else { fail("\(shot.name) has no caption for \(language)") }
      return text
    }
    while size > w * 0.04, !texts.allSatisfy({ measure(caption($0, size: size, color: .white, language: language), width: w * 0.86, size: size).fits }) { size -= 2 }
    try? files.removeItem(at: out)
    for (shot, text) in zip(found, texts) {
      autoreleasepool {
        render(raw: folder.appendingPathComponent("\(shot.name).png"), to: out.appendingPathComponent("\(shot.name).png"), text: text, language: language, size: size, frame: frame)
      }
      count += 1
    }
  }
}
print("\(count) screenshots written")
