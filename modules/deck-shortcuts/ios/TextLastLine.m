#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Keeps the last line of enlarged text on screen.
//
// React Native measures a paragraph, then rounds its box to whole pixels where it lands on the
// page. At a larger text size a line is rarely a whole number of pixels tall, and the rounding can
// leave the box one pixel short (71.33 points for 71.67). iOS then finds no room for the last line
// and leaves it out, cutting the line above at the edge. One pixel more to draw in is enough, and
// cannot let another line in. React Native ships prebuilt, so its source cannot be patched.
//
// The C++ arguments are passed by address on arm64, so this hands them on without knowing them;
// lib/nativeTextLastLine.test.ts fails when React Native changes the method.

#if defined(__arm64__)

typedef void (*DrawText)(id self, SEL command, const void *text, const void *paragraph, CGRect frame, id highlight);

static DrawText drawTextOriginal;

static void drawTextWithRoom(id self, SEL command, const void *text, const void *paragraph, CGRect frame, id highlight) {
  if (frame.size.height > 0) {
    frame.size.height += 1.0 / MAX(1.0, UITraitCollection.currentTraitCollection.displayScale);
  }
  drawTextOriginal(self, command, text, paragraph, frame, highlight);
}

@interface TusTextLastLine : NSObject
@end

@implementation TusTextLastLine

+ (void)load {
  Class manager = NSClassFromString(@"RCTTextLayoutManager");
  Method draw = class_getInstanceMethod(
      manager, NSSelectorFromString(@"drawAttributedString:paragraphAttributes:frame:drawHighlightPath:"));
  if (draw == NULL) {
    return;
  }
  drawTextOriginal = (DrawText)method_getImplementation(draw);
  method_setImplementation(draw, (IMP)drawTextWithRoom);
}

@end

#endif
