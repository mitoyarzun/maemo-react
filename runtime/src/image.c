/* image.setData, and the images of a list: decode an image file from memory. The
   decoders are gdk-pixbuf's; Diablo has the JPEG and PNG loaders. */
#include <gtk/gtk.h>
#include "mr.h"

#define MAX_SIZE 2048 /* larger than any use on an 800x480 screen */

typedef struct {
    int width, height; /* the box; 0 means no limit on that side */
} Box;

/* Scale during the load, so the JPEG loader decodes fewer pixels and the full
   size image is never in memory. Keep the proportions. */
static void on_size_prepared(GdkPixbufLoader *loader, int w, int h, gpointer data)
{
    const Box *box = data;
    double sx = box->width ? (double)box->width / w : G_MAXDOUBLE;
    double sy = box->height ? (double)box->height / h : G_MAXDOUBLE;
    double s = MIN(sx, sy);
    if (s == G_MAXDOUBLE)
        return;
    gdk_pixbuf_loader_set_size(loader, MAX(1, (int)(w * s + 0.5)), MAX(1, (int)(h * s + 0.5)));
}

/* Multiply the alpha of the four corners by the part of each pixel that is
   inside the arc, from 4x4 samples. pixbuf must have an alpha channel. */
static void round_corners(GdkPixbuf *pixbuf, int r)
{
    int w = gdk_pixbuf_get_width(pixbuf), h = gdk_pixbuf_get_height(pixbuf);
    int stride = gdk_pixbuf_get_rowstride(pixbuf);
    guchar *px = gdk_pixbuf_get_pixels(pixbuf);
    int x, y, i;
    r = MIN(r, MIN(w, h) / 2);
    for (y = 0; y < r; y++) {
        for (x = 0; x < r; x++) {
            int in = 0;
            for (i = 0; i < 16; i++) {
                double dx = r - (x + (i % 4 + 0.5) / 4), dy = r - (y + (i / 4 + 0.5) / 4);
                in += dx * dx + dy * dy <= (double)r * r;
            }
            if (in == 16)
                continue;
            for (i = 0; i < 4; i++) {
                guchar *p = px + (i & 1 ? h - 1 - y : y) * stride + (i & 2 ? w - 1 - x : x) * 4;
                p[3] = p[3] * in / 16;
            }
        }
    }
}

static int arg_size(JSContext *ctx, int argc, JSValueConst *argv, int i, const char *what, int *out)
{
    double v = 0;
    if (i < argc && !JS_IsUndefined(argv[i])
        && (!JS_IsNumber(argv[i]) || JS_ToFloat64(ctx, &v, argv[i]) || !(v >= 0 && v <= MAX_SIZE))) {
        JS_ThrowRangeError(ctx, "image.setData: the %s must be a number from 0 to %d", what, MAX_SIZE);
        return -1;
    }
    *out = (int)v;
    return 0;
}

/* Decode an image file, scaled to fit the box; no box means its own size. The
   caller owns the result. NULL means that an exception is set. */
static GdkPixbuf *decode(JSContext *ctx, JSValueConst data, Box *box, const char *helper)
{
    GdkPixbufLoader *loader;
    GdkPixbuf *pixbuf = NULL;
    GError *err = NULL;
    size_t len;
    uint8_t *buf;
    gboolean ok;

    if (!(buf = JS_GetArrayBuffer(ctx, &len, data))) /* a TypeError if it is not one */
        return NULL;
    loader = gdk_pixbuf_loader_new();
    if (box)
        g_signal_connect(loader, "size-prepared", G_CALLBACK(on_size_prepared), box);
    ok = gdk_pixbuf_loader_write(loader, buf, len, &err);
    /* Always close the loader. Only the first error is of interest. */
    ok = gdk_pixbuf_loader_close(loader, ok ? &err : NULL) && ok;
    if (ok && (pixbuf = gdk_pixbuf_loader_get_pixbuf(loader)))
        g_object_ref(pixbuf);
    g_object_unref(loader);
    if (!pixbuf)
        JS_ThrowTypeError(ctx, "%s: %s", helper, err ? err->message : "no image in the data");
    g_clear_error(&err);
    return pixbuf;
}

GdkPixbuf *mr_decode_image(JSContext *ctx, JSValueConst data, const char *helper)
{
    return decode(ctx, data, NULL, helper);
}

/* image.setData(buffer, width, height, radius): show the image, scaled to fit
   the box; 0 or undefined means no limit. Returns [width, height] in pixels.
   image.setData(null) clears the widget. A bad image keeps the old one. */
JSValue mr_image_set_data(JSContext *ctx, GObject *o, int argc, JSValueConst *argv)
{
    GdkPixbuf *pixbuf;
    Box box;
    int radius;
    JSValue result;

    if (argc < 1 || JS_IsNull(argv[0]) || JS_IsUndefined(argv[0])) {
        gtk_image_clear(GTK_IMAGE(o));
        return JS_NULL;
    }
    if (arg_size(ctx, argc, argv, 1, "width", &box.width) || arg_size(ctx, argc, argv, 2, "height", &box.height)
        || arg_size(ctx, argc, argv, 3, "radius", &radius))
        return JS_EXCEPTION;
    if (!(pixbuf = decode(ctx, argv[0], &box, "image.setData")))
        return JS_EXCEPTION;

    if (radius) {
        GdkPixbuf *rgba = gdk_pixbuf_add_alpha(pixbuf, FALSE, 0, 0, 0);
        g_object_unref(pixbuf);
        if (!rgba)
            return JS_ThrowOutOfMemory(ctx);
        pixbuf = rgba;
        round_corners(pixbuf, radius);
    }
    gtk_image_set_from_pixbuf(GTK_IMAGE(o), pixbuf);
    result = JS_NewArray(ctx);
    JS_SetPropertyUint32(ctx, result, 0, JS_NewInt32(ctx, gdk_pixbuf_get_width(pixbuf)));
    JS_SetPropertyUint32(ctx, result, 1, JS_NewInt32(ctx, gdk_pixbuf_get_height(pixbuf)));
    g_object_unref(pixbuf);
    return result;
}
