/* maemo:debug -- numbers for tests and benchmarks. */
#include <stdlib.h>
#include <gtk/gtk.h>
#include "mr.h"

static JSValue js_stats(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    JSMemoryUsage mu;
    JSValue o = JS_NewObject(ctx);
    JS_ComputeMemoryUsage(mr_rt, &mu);
    JS_SetPropertyStr(ctx, o, "handles", JS_NewInt32(ctx, mr_bridge_handle_count()));
    JS_SetPropertyStr(ctx, o, "closures", JS_NewInt32(ctx, mr_closure_count()));
    JS_SetPropertyStr(ctx, o, "jsMallocSize", JS_NewInt64(ctx, mu.malloc_size));
    return o;
}

static JSValue js_bridge_time(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    double v = mr_bridge_ms;
    mr_bridge_ms = 0;
    return JS_NewFloat64(ctx, v);
}

static JSValue js_flush_paint(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    gdk_window_process_all_updates();
    gdk_flush();
    return JS_UNDEFINED;
}

/* pressKey(window, name, down): send a key event to a shown window, as the X server does. */
static JSValue js_press_key(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    GObject *o = argc == 3 ? mr_arg_object(ctx, argv[0]) : NULL;
    const char *name;
    GdkEvent *ev;
    gboolean handled;
    if (!o)
        return argc == 3 ? JS_EXCEPTION : JS_ThrowTypeError(ctx, "pressKey: give the window, the key and true or false");
    if (!GTK_IS_WINDOW(o))
        return JS_ThrowTypeError(ctx, "pressKey: expected a GtkWindow, got a %s", G_OBJECT_TYPE_NAME(o));
    if (!(name = JS_ToCString(ctx, argv[1])))
        return JS_EXCEPTION;
    if (!GTK_WIDGET_DRAWABLE(o))
        return JS_FreeCString(ctx, name), JS_ThrowTypeError(ctx, "pressKey: show the window first");
    ev = gdk_event_new(JS_ToBool(ctx, argv[2]) ? GDK_KEY_PRESS : GDK_KEY_RELEASE);
    ev->key.window = g_object_ref(GTK_WIDGET(o)->window);
    ev->key.keyval = gdk_keyval_from_name(name);
    JS_FreeCString(ctx, name);
    handled = gtk_widget_event(GTK_WIDGET(o), ev);
    gdk_event_free(ev);
    return JS_NewBool(ctx, handled);
}

/* pointer(widget, 'enter', 'press' or 'release', x, y): send a pointer event to a shown widget. */
static JSValue js_pointer(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    GObject *o = argc == 4 ? mr_arg_object(ctx, argv[0]) : NULL;
    const char *type;
    GdkWindow *win;
    GdkEvent *ev;
    double x, y;
    int ox, oy;
    if (!o)
        return argc == 4 ? JS_EXCEPTION : JS_ThrowTypeError(ctx, "pointer: give the widget, 'enter', 'press' or 'release', x and y");
    if (!GTK_IS_WIDGET(o) || !GTK_WIDGET_DRAWABLE(o))
        return JS_ThrowTypeError(ctx, "pointer: expected a widget that is shown");
    if (JS_ToFloat64(ctx, &x, argv[2]) || JS_ToFloat64(ctx, &y, argv[3]) || !(type = JS_ToCString(ctx, argv[1])))
        return JS_EXCEPTION;
    win = GTK_IS_BUTTON(o) ? GTK_BUTTON(o)->event_window
        : GTK_IS_RANGE(o) ? GTK_RANGE(o)->event_window
        : GTK_IS_TREE_VIEW(o) ? gtk_tree_view_get_bin_window(GTK_TREE_VIEW(o)) : GTK_WIDGET(o)->window;
    gdk_window_get_origin(win, &ox, &oy);
    if (!strcmp(type, "enter")) {
        ev = gdk_event_new(GDK_ENTER_NOTIFY);
        ev->crossing.window = g_object_ref(win);
        ev->crossing.detail = GDK_NOTIFY_ANCESTOR;
    } else {
        ev = gdk_event_new(!strcmp(type, "press") ? GDK_BUTTON_PRESS : GDK_BUTTON_RELEASE);
        ev->button.window = g_object_ref(win);
        ev->button.button = 1;
        ev->button.x = x;
        ev->button.y = y;
        ev->button.x_root = ox + x;
        ev->button.y_root = oy + y;
        ev->button.device = gdk_device_get_core_pointer();
    }
    JS_FreeCString(ctx, type);
    mr_pan_event(ev);
    gdk_event_free(ev);
    return JS_UNDEFINED;
}

static JSValue js_gc(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    JS_RunGC(mr_rt);
    return JS_UNDEFINED;
}

static gchar *read_line(const char *path)
{
    gchar *s = NULL;
    if (!g_file_get_contents(path, &s, NULL, NULL))
        return NULL;
    return g_strstrip(s);
}

static JSValue js_cpu(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv)
{
    gchar *gov = read_line("/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor");
    gchar *khz = read_line("/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq");
    JSValue o;
    if (!gov) {
        g_free(khz);
        return JS_NULL;
    }
    o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "governor", JS_NewString(ctx, gov));
    JS_SetPropertyStr(ctx, o, "kHz", khz ? JS_NewInt32(ctx, atoi(khz)) : JS_NULL);
    g_free(gov);
    g_free(khz);
    return o;
}

static const JSCFunctionListEntry debug_funcs[] = {
    JS_CFUNC_DEF("stats", 0, js_stats),
    JS_CFUNC_DEF("bridgeTime", 0, js_bridge_time),
    JS_CFUNC_DEF("flushPaint", 0, js_flush_paint),
    JS_CFUNC_DEF("gc", 0, js_gc),
    JS_CFUNC_DEF("pressKey", 3, js_press_key),
    JS_CFUNC_DEF("pointer", 4, js_pointer),
    JS_CFUNC_DEF("cpu", 0, js_cpu),
};

static int debug_init(JSContext *ctx, JSModuleDef *m)
{
    return JS_SetModuleExportList(ctx, m, debug_funcs, G_N_ELEMENTS(debug_funcs));
}

JSModuleDef *mr_init_debug(JSContext *ctx, const char *name)
{
    JSModuleDef *m = JS_NewCModule(ctx, name, debug_init);
    if (!m)
        return NULL;
    JS_AddModuleExportList(ctx, m, debug_funcs, G_N_ELEMENTS(debug_funcs));
    return m;
}
