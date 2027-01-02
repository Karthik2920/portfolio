// Builds a captioned tour of Prepd's real app screens as an H.264 MP4.
// usage: tour <docs dir> <out.mp4> <poster.jpg>
import AVFoundation
import AppKit

let args = CommandLine.arguments
let dir = args[1], outPath = args[2], posterPath = args[3]
let W = 1280, H = 800, FPS: Int32 = 30

struct Scene { let file: String; let step: String; let caption: String; let zoomFrom: CGFloat; let zoomTo: CGFloat; let focus: CGPoint }
let scenes = [
  Scene(file: "desk",      step: "1", caption: "Hand over your résumé and the job.",          zoomFrom: 1.00, zoomTo: 1.07, focus: CGPoint(x: 0.35, y: 0.45)),
  Scene(file: "hallway",   step: "2", caption: "Every part of the app is a room you walk to.", zoomFrom: 1.02, zoomTo: 1.12, focus: CGPoint(x: 0.50, y: 0.45)),
  Scene(file: "interview", step: "3", caption: "Maya asks out loud. You answer out loud.",     zoomFrom: 1.00, zoomTo: 1.08, focus: CGPoint(x: 0.62, y: 0.40)),
  Scene(file: "fix",       step: "4", caption: "One thing to fix, then say it again.",         zoomFrom: 1.06, zoomTo: 1.00, focus: CGPoint(x: 0.35, y: 0.45)),
  Scene(file: "panel",     step: "5", caption: "Three interviewers talk about you after.",     zoomFrom: 1.00, zoomTo: 1.07, focus: CGPoint(x: 0.50, y: 0.40)),
  Scene(file: "learn",     step: "6", caption: "New to the field? Learn the job first.",       zoomFrom: 1.05, zoomTo: 1.00, focus: CGPoint(x: 0.40, y: 0.45)),
]
let sceneDur = 4.2, fade = 0.6, endDur = 3.4
let images = scenes.map { NSImage(contentsOfFile: "\(dir)/\($0.file).jpg")!.cgImage(forProposedRect: nil, context: nil, hints: nil)! }
let total = Double(scenes.count) * sceneDur + endDur
let frames = Int(total * Double(FPS))

try? FileManager.default.removeItem(atPath: outPath)
let writer = try! AVAssetWriter(outputURL: URL(fileURLWithPath: outPath), fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 1_300_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60]])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(input); writer.startWriting(); writer.startSession(atSourceTime: .zero)

func ease(_ t: Double) -> CGFloat { let x = max(0, min(1, t)); return CGFloat(x * x * (3 - 2 * x)) }

func drawImage(_ ctx: CGContext, _ img: CGImage, _ s: Scene, _ t: Double, alpha: CGFloat) {
  let k = s.zoomFrom + (s.zoomTo - s.zoomFrom) * ease(t)
  let iw = CGFloat(img.width), ih = CGFloat(img.height)
  let base = max(CGFloat(W) / iw, CGFloat(H) / ih) * k
  let dw = iw * base, dh = ih * base
  // keep the focus point steady while zooming, without showing edges
  var x = CGFloat(W) / 2 - dw * s.focus.x, y = CGFloat(H) / 2 - dh * (1 - s.focus.y)
  x = min(0, max(CGFloat(W) - dw, x)); y = min(0, max(CGFloat(H) - dh, y))
  ctx.saveGState(); ctx.setAlpha(alpha); ctx.interpolationQuality = .high
  ctx.draw(img, in: CGRect(x: x, y: y, width: dw, height: dh)); ctx.restoreGState()
}

func text(_ s: String, _ font: NSFont, _ color: NSColor, at p: CGPoint, kern: CGFloat = 0) -> CGSize {
  let a = NSAttributedString(string: s, attributes: [.font: font, .foregroundColor: color, .kern: kern])
  a.draw(at: p); return a.size()
}

func caption(_ ctx: CGContext, _ s: Scene, alpha: CGFloat, rise: CGFloat) {
  let g = NSGraphicsContext(cgContext: ctx, flipped: false); NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = g
  ctx.saveGState(); ctx.setAlpha(alpha)
  let font = NSFont(name: "AvenirNext-DemiBold", size: 26)!, small = NSFont(name: "AvenirNext-Bold", size: 15)!
  let cs = NSAttributedString(string: s.caption, attributes: [.font: font]).size()
  let boxW = cs.width + 96, boxH: CGFloat = 60, bx: CGFloat = 40, by: CGFloat = 40 - rise
  ctx.setFillColor(NSColor(calibratedRed: 0.08, green: 0.03, blue: 0.05, alpha: 0.88).cgColor)
  ctx.addPath(CGPath(roundedRect: CGRect(x: bx, y: by, width: boxW, height: boxH), cornerWidth: 12, cornerHeight: 12, transform: nil)); ctx.fillPath()
  ctx.setFillColor(NSColor(calibratedRed: 1, green: 0.29, blue: 0.11, alpha: 1).cgColor)
  ctx.fillEllipse(in: CGRect(x: bx + 16, y: by + 15, width: 30, height: 30))
  _ = text(s.step, small, .white, at: CGPoint(x: bx + 26, y: by + 20))
  _ = text(s.caption, font, .white, at: CGPoint(x: bx + 62, y: by + 14))
  ctx.restoreGState(); NSGraphicsContext.restoreGraphicsState()
}

func badge(_ ctx: CGContext) {
  let g = NSGraphicsContext(cgContext: ctx, flipped: false); NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = g
  let f = NSFont(name: "AvenirNext-DemiBold", size: 14)!
  let label = "APP TOUR · REAL SCREENS"
  let sz = NSAttributedString(string: label, attributes: [.font: f, .kern: 1.2]).size()
  let r = CGRect(x: CGFloat(W) - sz.width - 68, y: 55, width: sz.width + 28, height: 30)
  ctx.setFillColor(NSColor(white: 0, alpha: 0.55).cgColor)
  ctx.addPath(CGPath(roundedRect: r, cornerWidth: 15, cornerHeight: 15, transform: nil)); ctx.fillPath()
  _ = text(label, f, NSColor(white: 1, alpha: 0.9), at: CGPoint(x: r.minX + 14, y: r.minY + 6), kern: 1.2)
  NSGraphicsContext.restoreGraphicsState()
}

func endCard(_ ctx: CGContext, _ t: Double) {
  ctx.setFillColor(NSColor(calibratedRed: 0.16, green: 0.04, blue: 0.09, alpha: 1).cgColor); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
  let g = NSGraphicsContext(cgContext: ctx, flipped: false); NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = g
  let a = ease(t * 2.2)
  ctx.saveGState(); ctx.setAlpha(a)
  let serif = NSFont(name: "Didot", size: 64) ?? NSFont.systemFont(ofSize: 60)
  let line1 = "Say it here", line2 = "before you say it there."
  let s1 = NSAttributedString(string: line1, attributes: [.font: serif]).size(), s2 = NSAttributedString(string: line2, attributes: [.font: serif]).size()
  _ = text(line1, serif, .white, at: CGPoint(x: (CGFloat(W) - s1.width) / 2, y: 430 + 10 * (1 - a)))
  _ = text(line2, serif, .white, at: CGPoint(x: (CGFloat(W) - s2.width) / 2, y: 350 + 10 * (1 - a)))
  let f = NSFont(name: "AvenirNext-DemiBold", size: 22)!
  let sub = "Prepd · free for Mac · karthiksaraf.dev/prepd"
  let ss = NSAttributedString(string: sub, attributes: [.font: f]).size()
  _ = text(sub, f, NSColor(calibratedRed: 1, green: 0.62, blue: 0.5, alpha: 1), at: CGPoint(x: (CGFloat(W) - ss.width) / 2, y: 270))
  ctx.restoreGState(); NSGraphicsContext.restoreGraphicsState()
}

var posterSaved = false
for i in 0..<frames {
  while !input.isReadyForMoreMediaData { usleep(2000) }
  var pb: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
  CVPixelBufferLockBaseAddress(pb!, [])
  let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb!), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pb!),
                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
  let t = Double(i) / Double(FPS)
  let idx = Int(t / sceneDur)
  if idx < scenes.count {
    let local = t - Double(idx) * sceneDur
    drawImage(ctx, images[idx], scenes[idx], local / sceneDur, alpha: 1)
    // crossfade into the next scene (or the end card) during the last `fade` seconds
    if local > sceneDur - fade {
      let a = ease((local - (sceneDur - fade)) / fade)
      if idx + 1 < scenes.count { drawImage(ctx, images[idx + 1], scenes[idx + 1], 0, alpha: a) }
      else { ctx.saveGState(); ctx.setAlpha(a); endCard(ctx, 0); ctx.restoreGState() }
    }
    let ca = min(ease((local - 0.35) / 0.4), 1 - ease((local - (sceneDur - fade - 0.3)) / 0.35))
    if ca > 0 { caption(ctx, scenes[idx], alpha: ca, rise: 10 * (1 - ca)) }
    badge(ctx)
  } else {
    endCard(ctx, (t - Double(scenes.count) * sceneDur) / endDur)
  }
  if !posterSaved && idx == 2 && t - 2 * sceneDur > 1.4, let img = ctx.makeImage() {
    let rep = NSBitmapImageRep(cgImage: img)
    try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.82])!.write(to: URL(fileURLWithPath: posterPath)); posterSaved = true
  }
  CVPixelBufferUnlockBaseAddress(pb!, [])
  adaptor.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: FPS))
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
print("status", writer.status.rawValue, writer.error?.localizedDescription ?? "ok", "frames", frames, "seconds", total)
