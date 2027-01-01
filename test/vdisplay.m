// Ненастоящий второй экран для проверки --hdmi на Mac без телевизора. Держится, пока программа запущена.
// clang -fobjc-arc -framework Foundation -framework CoreGraphics test/vdisplay.m -o live/vdisplay && live/vdisplay &
// live/vdisplay --list – какие экраны видит система.
// Классы CGVirtualDisplay в macOS есть, но не описаны, поэтому берутся по имени.
#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>

@interface CGVirtualDisplayDescriptor : NSObject
@property (retain) dispatch_queue_t queue;
@property (retain) NSString *name;
@property unsigned int maxPixelsWide, maxPixelsHigh, serialNum, productID, vendorID;
@property CGSize sizeInMillimeters;
@property CGPoint redPrimary, greenPrimary, bluePrimary, whitePoint;
@end
@interface CGVirtualDisplayMode : NSObject
- (instancetype)initWithWidth:(unsigned int)w height:(unsigned int)h refreshRate:(double)r;
@end
@interface CGVirtualDisplaySettings : NSObject
@property unsigned int hiDPI;
@property (retain) NSArray *modes;
@end
@interface CGVirtualDisplay : NSObject
@property (readonly) unsigned int displayID;
- (instancetype)initWithDescriptor:(id)d;
- (BOOL)applySettings:(id)s;
@end

static void list(void) {
  CGDirectDisplayID ids[8]; uint32_t n = 0; CGGetOnlineDisplayList(8, ids, &n); printf("экранов: %u\n", n);
  for (uint32_t i = 0; i < n; i++) { CGRect r = CGDisplayBounds(ids[i]); printf("  %u: %.0f,%.0f %.0fx%.0f активен %d спит %d повторяет %u основной %d\n", ids[i], r.origin.x, r.origin.y, r.size.width, r.size.height, CGDisplayIsActive(ids[i]), CGDisplayIsAsleep(ids[i]), CGDisplayMirrorsDisplay(ids[i]), CGDisplayIsMain(ids[i])); }
  fflush(stdout);
}

static id make(NSString *name, unsigned w, unsigned h, unsigned n) {
  CGVirtualDisplayDescriptor *d = [NSClassFromString(@"CGVirtualDisplayDescriptor") new];
  d.queue = dispatch_get_global_queue(QOS_CLASS_USER_INTERACTIVE, 0); d.name = name; d.maxPixelsWide = w; d.maxPixelsHigh = h; d.sizeInMillimeters = CGSizeMake(w * .6, h * .6); d.productID = 0x1234 + n; d.vendorID = 0x3456; d.serialNum = n;
  d.redPrimary = CGPointMake(.64, .33); d.greenPrimary = CGPointMake(.3, .6); d.bluePrimary = CGPointMake(.15, .06); d.whitePoint = CGPointMake(.3127, .329);
  CGVirtualDisplay *v = [[NSClassFromString(@"CGVirtualDisplay") alloc] initWithDescriptor:d]; CGVirtualDisplaySettings *s = [NSClassFromString(@"CGVirtualDisplaySettings") new]; s.hiDPI = 0;
  s.modes = @[[[NSClassFromString(@"CGVirtualDisplayMode") alloc] initWithWidth:w height:h refreshRate:60]];
  BOOL ok = v && [v applySettings:s]; printf("экран %u %s\n", v.displayID, ok ? "готов" : "не настроился"); fflush(stdout); return v ?: (id)@0;
}

int main(int argc, char **argv) {
  @autoreleasepool {
    if (argc > 1) { list(); return 0; }
    if (!NSClassFromString(@"CGVirtualDisplay")) { puts("нет CGVirtualDisplay"); return 1; }
    NSArray *keep = @[make(@"TEST TV", 1920, 1080, 1), make(@"TEST DESK", 1600, 900, 2)]; (void)keep;
    CFRunLoopRunInMode(kCFRunLoopDefaultMode, 2, false); list();
    // по умолчанию macOS может повторять один экран на другом; нужны два отдельных
    CGDirectDisplayID ids[8]; uint32_t n = 0; CGGetOnlineDisplayList(8, ids, &n); CGDisplayConfigRef c; CGBeginDisplayConfiguration(&c); int x = 0;
    for (uint32_t i = 0; i < n; i++) { CGConfigureDisplayMirrorOfDisplay(c, ids[i], kCGNullDirectDisplay); CGConfigureDisplayOrigin(c, ids[i], x, 0); x += (int)CGDisplayPixelsWide(ids[i]); }
    printf("расстановка: ошибка %d\n", CGCompleteDisplayConfiguration(c, kCGConfigureForSession)); CFRunLoopRunInMode(kCFRunLoopDefaultMode, 2, false); list();
    CFRunLoopRun(); for (;;) CFRunLoopRunInMode(kCFRunLoopDefaultMode, 3600, false);
  }
}
