/* Scroll a scrolled window by dragging its content. GTK 2 has nothing for this.
 *
 * All events pass through here before GTK. A press on the content of a window
 * with drag scroll is held back until the user lifts the finger:
 * - no movement: GTK gets the press and the release, so it is a normal tap;
 * - a movement of THRESHOLD pixels: the content follows the finger, and GTK
 *   gets neither, so no button is clicked and no row is selected.
 *
 * While the finger is down, a timer reads its position. The timer has a lower
 * priority than the drawing, so each step is on the screen before the next
 * one starts, and a slow processor gets fewer steps, not a queue of them. */
#include <gtk/gtk.h>
#include "mr.h"

#define THRESHOLD 16
#define POLL_MS 15
#define POLL_PRIORITY (GDK_PRIORITY_REDRAW + 10)

static const char flag[] = "mr-drag-scroll";

static struct {
    GtkWidget *scrolled; /* not NULL while a press is held back; owned */
    GQueue held;         /* the press, and a double-click press after it */
    double start_y;      /* of the finger, on the screen */
    double start_value;  /* of the adjustment */
    gboolean panning;
    guint poll;
} pan;

static void forget(void)
{
    GdkEvent *ev;
    while ((ev = g_queue_pop_head(&pan.held)))
        gdk_event_free(ev);
    if (pan.poll)
        g_source_remove(pan.poll);
    pan.poll = 0;
    pan.panning = FALSE;
    if (pan.scrolled)
        g_object_unref(pan.scrolled);
    pan.scrolled = NULL;
}

static GtkAdjustment *adjustment(GtkWidget *scrolled)
{
    return gtk_scrolled_window_get_vadjustment(GTK_SCROLLED_WINDOW(scrolled));
}

/* The scrolled window that a press on this widget drags, or NULL. */
static GtkWidget *find_scrolled(GtkWidget *w)
{
    GtkWidget *grab = gtk_grab_get_current();
    for (; w; w = gtk_widget_get_parent(w)) {
        GtkAdjustment *a;
        /* These use a drag, or open at the press. */
        if (GTK_IS_RANGE(w) || GTK_IS_EDITABLE(w) || GTK_IS_TEXT_VIEW(w) || GTK_IS_COMBO_BOX(w))
            return NULL;
        if (!GTK_IS_SCROLLED_WINDOW(w) || !g_object_get_data(G_OBJECT(w), flag))
            continue;
        a = adjustment(w);
        if (a->upper - a->lower <= a->page_size)
            return NULL;
        /* A menu or a dialog is open: the press is for that. */
        if (grab && grab != w && !gtk_widget_is_ancestor(w, grab))
            return NULL;
        return w;
    }
    return NULL;
}

static void move_to(double y)
{
    GtkAdjustment *a;
    double d = pan.start_y - y, v;
    if (!pan.panning && d < THRESHOLD && d > -THRESHOLD)
        return;
    pan.panning = TRUE;
    a = adjustment(pan.scrolled);
    v = CLAMP(pan.start_value + d, a->lower, MAX(a->lower, a->upper - a->page_size));
    if (v != a->value)
        gtk_adjustment_set_value(a, v);
}

static gboolean on_poll(gpointer unused)
{
    GdkModifierType mask;
    int y;
    gdk_display_get_pointer(gtk_widget_get_display(pan.scrolled), NULL, NULL, &y, &mask);
    if (!(mask & GDK_BUTTON1_MASK)) {
        /* The release event has the last position. */
        pan.poll = 0;
        return FALSE;
    }
    /* The scroll can run JavaScript, which can remove the widget. */
    move_to(y);
    return pan.poll != 0;
}

void mr_pan_event(GdkEvent *ev)
{
    GtkWidget *w;
    GdkEvent *held;
    switch (ev->type) {
    case GDK_BUTTON_PRESS:
        if (ev->button.button != 1)
            break;
        forget(); /* a press whose release never came */
        w = gtk_get_event_widget(ev);
        if (!w || !(w = find_scrolled(w)))
            break;
        pan.scrolled = g_object_ref(w);
        pan.start_y = ev->button.y_root;
        pan.start_value = adjustment(w)->value;
        g_queue_push_tail(&pan.held, gdk_event_copy(ev));
        pan.poll = g_timeout_add_full(POLL_PRIORITY, POLL_MS, on_poll, NULL, NULL);
        return;
    case GDK_2BUTTON_PRESS:
    case GDK_3BUTTON_PRESS:
        if (!pan.scrolled || ev->button.button != 1)
            break;
        g_queue_push_tail(&pan.held, gdk_event_copy(ev));
        return;
    case GDK_MOTION_NOTIFY:
        if (pan.scrolled)
            return;
        break;
    case GDK_BUTTON_RELEASE:
        if (!pan.scrolled || ev->button.button != 1)
            break;
        move_to(ev->button.y_root);
        if (pan.panning) {
            forget();
            return;
        }
        while ((held = g_queue_pop_head(&pan.held))) {
            gtk_main_do_event(held);
            gdk_event_free(held);
        }
        forget();
        break;
    default:
        break;
    }
    gtk_main_do_event(ev);
}

static void on_event(GdkEvent *ev, gpointer unused)
{
    mr_pan_event(ev);
}

/* The viewport does not ask X for presses, so one on a label would be lost. */
void mr_pan_child(GtkWidget *scrolled, GtkWidget *child)
{
    if (GTK_IS_VIEWPORT(child) && g_object_get_data(G_OBJECT(scrolled), flag))
        gtk_widget_add_events(child, GDK_BUTTON_PRESS_MASK | GDK_BUTTON_RELEASE_MASK);
}

void mr_pan_set(GtkWidget *scrolled, gboolean on)
{
    static gboolean installed;
    GtkWidget *child = gtk_bin_get_child(GTK_BIN(scrolled));
    g_object_set_data(G_OBJECT(scrolled), flag, GINT_TO_POINTER(on));
    if (!on && pan.scrolled == scrolled)
        forget();
    if (!on)
        return;
    if (child)
        mr_pan_child(scrolled, child);
    if (!installed)
        gdk_event_handler_set(on_event, NULL, NULL);
    installed = TRUE;
}
