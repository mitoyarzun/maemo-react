/* One copy of each application. The first copy owns an X selection with the
   application id in its name. A later start finds the owner, asks it to show
   its window, and ends. The X server drops the selection when the owner
   ends, also after a crash, so no lock file can stay behind. */
#include <gtk/gtk.h>
#include <gdk/gdkx.h>
#include "mr.h"

static Atom show_atom;
static GSList *windows; /* the shown windows of the application, as weak pointers */

static void window_gone(gpointer data, GObject *window)
{
    windows = g_slist_remove(windows, window);
}

void mr_single_add_window(GtkWindow *window)
{
    if (g_slist_find(windows, window))
        return;
    windows = g_slist_append(windows, window);
    g_object_weak_ref(G_OBJECT(window), window_gone, NULL);
}

static GdkFilterReturn on_message(GdkXEvent *xevent, GdkEvent *event, gpointer data)
{
    XEvent *x = xevent;
    GSList *l;
    if (x->type != ClientMessage || x->xclient.message_type != show_atom)
        return GDK_FILTER_CONTINUE;
    for (l = windows; l; l = l->next)
        if (GTK_WIDGET_VISIBLE(l->data)) /* a window that still loads comes by itself */
            gtk_window_present(GTK_WINDOW(l->data));
    return GDK_FILTER_REMOVE;
}

/* Returns TRUE when another copy runs; it then shows its window. */
gboolean mr_single_instance(const char *id)
{
    Display *dpy = GDK_DISPLAY();
    GtkWidget *owner = gtk_invisible_new();
    gchar *name = g_strconcat("_MAEMO_REACT_APP_", id, NULL);
    Atom selection = XInternAtom(dpy, name, False);
    Window other;
    g_free(name);
    show_atom = XInternAtom(dpy, "_MAEMO_REACT_SHOW", False);
    gtk_widget_realize(owner);
    gdk_window_add_filter(owner->window, on_message, NULL);
    /* Two starts at the same moment must not both find no owner. */
    XGrabServer(dpy);
    other = XGetSelectionOwner(dpy, selection);
    if (other == None)
        XSetSelectionOwner(dpy, selection, GDK_WINDOW_XID(owner->window), CurrentTime);
    XUngrabServer(dpy);
    if (other != None) {
        XEvent ev = { 0 };
        ev.xclient.type = ClientMessage;
        ev.xclient.window = other;
        ev.xclient.message_type = show_atom;
        ev.xclient.format = 32;
        gdk_error_trap_push(); /* the other copy can end just now */
        XSendEvent(dpy, other, False, NoEventMask, &ev);
        XSync(dpy, False);
        gdk_error_trap_pop();
    }
    XFlush(dpy);
    return other != None;
}
