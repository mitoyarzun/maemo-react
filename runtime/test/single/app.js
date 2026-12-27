// An application that prints a line each time its window comes on the screen.
import { create, call, connect, set } from 'maemo:gobject';
const w = create('GtkWindow');
set(w, 'title', 'mr-single');
connect(w, 'map-event', () => { console.log('mapped'); return false; });
call(w, 'window.registerProgram');
call(w, 'widget.show');
