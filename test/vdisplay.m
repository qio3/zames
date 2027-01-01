// Ненастоящий второй экран для проверки --hdmi на Mac без телевизора. Держится, пока программа запущена.
// clang -fobjc-arc -framework Foundation -framework CoreGraphics test/vdisplay.m -o live/vdisplay && live/vdisplay &
// Классы CGVirtualDisplay в macOS есть, но не описаны, поэтому берутся по имени.
#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>

@interface CGVirtualDisplayDescriptor : NSObject
@property (retain) dispatch_queue_t queue;
@property (retain) NSString *name;
@property unsigned int maxPixelsWide, maxPixelsHigh, serialNum, productID, vendorID;
@property CGSize sizeInMillimeters;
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

int main(void) {
  @autoreleasepool {
    CGVirtualDisplayDescriptor *d = [NSClassFromString(@"CGVirtualDisplayDescriptor") new];
    if (!d) { puts("нет CGVirtualDisplay"); return 1; }
    d.queue = dispatch_get_main_queue(); d.name = @"TEST TV"; d.maxPixelsWide = 1920; d.maxPixelsHigh = 1080; d.sizeInMillimeters = CGSizeMake(1210, 680); d.productID = 0x2027; d.vendorID = 0x2027; d.serialNum = 1;
    CGVirtualDisplay *v = [[NSClassFromString(@"CGVirtualDisplay") alloc] initWithDescriptor:d];
    CGVirtualDisplaySettings *s = [NSClassFromString(@"CGVirtualDisplaySettings") new]; s.hiDPI = 0;
    s.modes = @[[[NSClassFromString(@"CGVirtualDisplayMode") alloc] initWithWidth:1920 height:1080 refreshRate:60]];
    BOOL ok = v && [v applySettings:s]; printf("экран %u %s\n", v.displayID, ok ? "готов" : "не настроился"); fflush(stdout);
    if (!ok) return 1;
    // по умолчанию macOS может повторять на нём основной экран; нужен отдельный, справа
    [NSThread sleepForTimeInterval:1]; CGDisplayConfigRef c; CGBeginDisplayConfiguration(&c); CGConfigureDisplayMirrorOfDisplay(c, v.displayID, kCGNullDirectDisplay); CGConfigureDisplayOrigin(c, v.displayID, (int)CGDisplayPixelsWide(CGMainDisplayID()), 0);
    CGError e = CGCompleteDisplayConfiguration(c, kCGConfigureForSession); [NSThread sleepForTimeInterval:1];
    CGDirectDisplayID ids[8]; uint32_t n = 0; CGGetActiveDisplayList(8, ids, &n); printf("расположение: ошибка %d, активных экранов %u\n", e, n);
    for (uint32_t i = 0; i < n; i++) { CGRect r = CGDisplayBounds(ids[i]); printf("  %u: %.0f,%.0f %.0fx%.0f повтор %d\n", ids[i], r.origin.x, r.origin.y, r.size.width, r.size.height, CGDisplayIsInMirrorSet(ids[i])); }
    fflush(stdout);
    dispatch_main();
  }
}
