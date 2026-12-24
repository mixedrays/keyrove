# keyrove Glossary

keyrove moves keyboard focus through lists, grids, and trees. These terms describe its handlers, groups and items, actions and keys, keypress outcomes, roving tab stops, and typeahead, and mark where the application's widget takes over.

## Handlers

**Stateless handler**:
A keypress handler that keeps nothing between keypresses, reading its group's items and settings from the current document and its options on each one.
In keyrove, the navigation handler and the tree handler are stateless; the typeahead handler keeps its typeahead buffer.
_Avoid_: Navigation instance, controller, store

## Groups and items

**Group**:
A root's item sequence together with the root's settings. Every group is a list or a grid.
In keyrove, a group is a navigation unit, not the ARIA `group` role; one widget can contain several groups.
_Avoid_: Collection, widget, root

**Root**:
The element whose items and settings define a group. For a keypress, it is the nearest root at or above the event target, otherwise the listener.
_Avoid_: Container, wrapper

**Listener**:
The element a keyrove handler is attached to, which can serve several roots. It is the fallback root and bounds the reach of focus keys and exit.
_Avoid_: Handler, root

**Nested root**:
A root inside another root's group, whose own group has separate key bindings and a separate roving tab stop. The outer group's item sequence still runs through the nested root's items.
_Avoid_: Child group, subgroup, isolated group

**Item**:
An element designated for a group's navigation. Designation alone does not make it navigable or able to receive focus.
In keyrove, an item is defined by designation, not by its ARIA role.
_Avoid_: Option, node, entry

**Item sequence**:
A group's items in navigation order. Skipped items keep their place; disabled items keep theirs in a grid and are removed from a list. The order is document order unless a function supplies the items in another order.
In keyrove, the item sequence ignores visual layout, so CSS reordering does not change it.
_Avoid_: Tab order, visual order, item list

**Own item**:
An item in a group's item sequence that does not belong to a nested root; an item that is itself a nested root belongs to the group around it. Roving tab stops and boundary actions use own items, while stride actions use the whole item sequence.
_Avoid_: Direct child, child item

**Navigable item**:
An item that is neither skipped nor disabled, and so can be the destination of an action. Being navigable does not guarantee that the element can receive focus.
_Avoid_: Focusable item, enabled item

**Skipped item**:
An item that keeps its place in the item sequence but is not navigable. Skipping alone does not take the item out of the Tab order.
_Avoid_: Disabled item, hidden item, removed item

**Disabled item**:
An item carrying the `disabled` attribute, or disabled by an ancestor `<fieldset disabled>` (it matches `:disabled`). It is neither navigable nor a focus key's destination, and it is never the focused item or the holder of the roving tab stop. In a list it is removed from the item sequence; in a grid it keeps its place, so the rows match the layout.
In keyrove, `aria-disabled` alone does not make a disabled item.
_Avoid_: Skipped item, inactive item, unavailable item

**Focused item**:
The innermost own item that contains browser focus, on itself or on a descendant. Where no own item contains it, the innermost item of a nested root that does.
In keyrove, the focused item differs from the focused element when focus is on a control inside an item, or in a nested root inside it.
_Avoid_: Active item, selected item, position

**Current item**:
The item a stride action starts from: the one the application passes as `from`, otherwise the focused item. An application that passes one keeps the record of it, separate from focus and from its selection.
In keyrove, an item passed as `from` that is not in the item sequence counts as no current item, so the action is a group entry.
_Avoid_: Active item, highlighted item, virtual focus

## Layout

**List**:
A group with a column count of one, in any orientation.
_Avoid_: Vertical group, one-dimensional group

**Grid**:
A group with a column count above one, whose item sequence fills consecutive rows of that many items.
In keyrove, "grid" means a column count above one, which a CSS grid or a wrapping layout can supply; neither the ARIA `grid` role nor on-screen geometry makes a group a grid on its own.
_Avoid_: Matrix, table, spatial navigation

**Column count**:
The number of items per row of a group's item sequence, either fixed or counted on screen, from the root's CSS grid columns or from the items on its first line, disabled ones included. A column count of one makes a list.
_Avoid_: Row length, width

**Orientation**:
The axis, or both axes, of a list's default bindings for next and previous item.
In keyrove, orientation applies only to lists and never reorders the item sequence; a grid's next and previous item actions always run along its rows.
_Avoid_: Direction, flow

**Reading direction**:
The left-to-right or right-to-left text direction at a group's root, which decides the horizontal default bindings for next and previous item.
In keyrove, reading direction affects only default bindings; an explicit key binding keeps its literal key.
_Avoid_: Text direction, RTL mode

**Page length**:
The distance of a page jump: that many items in a list, or rows in a grid. Skipped items, and a grid's disabled ones, count toward it, though a page jump never lands on one.
In keyrove, page length is a fixed count, not the number of items visible in a scrolled viewport.
_Avoid_: Page size, visible-page size

**Looping**:
A list setting under which next and previous item actions continue past one end of the item sequence to the navigable item at the other end.
In keyrove, only lists loop, and only for next and previous item; "cycle" is reserved for typeahead's cycle mode.
_Avoid_: Wrapping, cycling, circular navigation

## Actions and moves

**Action**:
The navigation operation a keypress or a call from code resolves to: a stride action, a boundary action, a jump to a focus key's destination, or a typeahead match.
In keyrove, an action is what was requested; a move is what happened.
_Avoid_: Intent, command

**Move**:
A transfer of browser focus, made by keyrove, that lands on or inside its destination.
In keyrove, "move" means focus actually transferred; an action that ends as a consumed no-op is not a move.
_Avoid_: Navigation, focus change

**Reported move**:
A stride action's destination given to the application without focusing it or writing `tabindex`, under `focus: false`. The application makes it the current item.
_Avoid_: Virtual move, dry run, peek

**Stride action**:
An action through a group's item sequence: next or previous item, next or previous row, the ends of the group or row, or a page jump. Row actions exist only in grids and keep the column, except a next-row move into a short last row, which lands on the row's nearest navigable item. Next and previous item actions continue across rows.
_Avoid_: Arrow action, step

**Group entry**:
A move into a group while none of its items holds focus. By keypress, next and previous item or row actions, focus keys, typeahead matches, exit and Tab redirects can make one; the ends and page jumps cannot. A keypress's item or row action lands on the roving tab stop, while a programmatic action starts from it. In a group without a stop, a forward action enters at the first navigable item, a backward one at the last, whether or not the list loops.
In keyrove, group entry is distinct from enter, the boundary action into a nested root.
_Avoid_: Enter, focus-in

**Boundary action**:
An action between a nested root's group and the group around it: enter or exit. Neither has a default binding.
_Avoid_: Drill-down, tree expansion

**Enter**:
The boundary action from the focused item into the first nested root inside it, landing on that group's roving tab stop when navigable, otherwise on its first navigable own item.
In keyrove, enter names this action, never the Enter key, which stays unbound for activation.
_Avoid_: Drill in, expand, open

**Exit**:
The boundary action from a nested root to a navigable own item of the group around it: the innermost one containing the nested root, otherwise the nearest one after it, otherwise the nearest one before it. Exit never leaves the listener.
In keyrove, exit names this action, never the Escape key or a loss of focus.
_Avoid_: Back out, collapse, escape

**Extending move**:
A move by a stride action made with Shift held, in a group set to extend, where each default binding also answers with Shift added. The move reports that it extends, so the widget can extend its selection from its anchor to the destination.
In keyrove, extending changes only which combos match and what the result reports; the anchor and the range belong to the widget.
_Avoid_: Range move, shift move, selection move

**Programmatic action**:
A stride action requested by name from code rather than by a keypress, independent of key bindings. It acts from the focused item, otherwise from the roving tab stop, which it focuses when the action has nowhere to go from there, otherwise as a group entry.
In keyrove, app code that focuses an element directly makes programmatic focus, not a programmatic action.
_Avoid_: Programmatic move, synthetic keypress

## Keys

**Combo**:
A physical key code with an exact set of modifiers: declared modifiers must be held and undeclared ones must not. The platform modifier means Command on Apple platforms and Control elsewhere.
In keyrove, a combo names a physical key, never a typed character.
_Avoid_: Chord, keystroke, hotkey

**Key binding**:
The combos a stride or boundary action of a group answers to: its explicit binding where one is set, otherwise its default binding. An explicit binding replaces the default rather than adding to it, and a disabled binding answers to no combo.
_Avoid_: Shortcut, keymap, key mapping

**Default binding**:
The combo a stride action answers to without an explicit key binding, chosen by whether the group is a list or a grid, its orientation, and its reading direction. Boundary actions have no default binding.
_Avoid_: Built-in key, fallback key

**Focus key**:
A combo assigned to one destination element, item or not, rather than to a stride or boundary action. It takes precedence over key bindings and reaches any root within the listener.
_Avoid_: Focus shortcut, access key, jump key

**Tab redirect**:
Where Tab or Shift+Tab goes from one element, named by the application in place of the browser's order. A loop of redirects keeps Tab inside a group; it doesn't hold focus against pointer or code.
_Avoid_: Focus trap, focus lock, target

**Editable target**:
An event target inside a text field, select, editable content, or another input whose native behavior uses the keys keyrove binds. From an editable target, only focus keys pressed with Control, Alt, or Meta act, unless AltGr is held. Under `fieldEdges`, a bare arrow also leaves a text field at the edge of its text.
In keyrove, buttons, checkboxes, and similar inputs are not editable targets, so navigation works from them.
_Avoid_: Input, form field, text input

## Keypress outcomes

**Consumed key**:
A keypress keyrove claims by preventing its browser default, whether or not a move follows.
In keyrove, consuming a key never stops its propagation.
_Avoid_: Handled key, captured key, swallowed key

**Consumed no-op**:
A consumed key that produces no move, such as an action at the end of a list or one where no destination can receive focus.
_Avoid_: Failed move, ignored key

**Untouched key**:
A keypress keyrove leaves to the browser and other handlers, including one whose default an earlier handler already prevented.
_Avoid_: Unhandled key, ignored key, passed-through key

## Roving tabindex

**Roving tabindex**:
A focus arrangement in which a group's roving items share one tab stop that travels with focus. Each nested root keeps its own roving tab stop.
_Avoid_: Roving focus, focus trap

**Roving item**:
An item that takes part in roving tabindex, whether or not it holds the roving tab stop. Participation is set per item or for the whole group.
_Avoid_: Tab-stop holder, stop item

**Roving tab stop**:
The one roving item among a group's own items that Tab reaches when moving into the group: a navigable item when the group has one, otherwise a skipped one, so the group stays in the Tab order. It travels with focus inside the group. When focus leaves, it stays on the last focused item, so Tab returns there, unless the group has a preferred item, which takes it back.
_Avoid_: Tab entry point, anchor item

**Preferred item**:
The first navigable roving item among a group's own items that the application marks as the one the roving tab stop returns to when focus leaves the group, such as a listbox's selected option or a tab list's active tab. A group needs none.
In keyrove, the application names it, with an attribute or a selector or predicate; keyrove reads no selection state itself.
_Avoid_: Selected item, home item, initial item

**Eligible item**:
A roving item that a fresh roving tab stop goes to before the others, such as a control the application can use right now. Eligible and non-eligible items stay equally navigable. When the application names no eligible items, every item is eligible.
In keyrove, the application says what counts as eligible, with a selector or predicate; keyrove reads no ARIA, so an `aria-disabled` item is eligible unless the application says otherwise.
_Avoid_: Available item, enabled item, preferred item

## Typeahead

**Typeahead**:
Navigation to a navigable item by typing the start of its typeahead label. Matching uses typed characters, not combos.
In keyrove, typeahead only moves focus; it never filters or hides items.
_Avoid_: Type-to-select, find-as-you-type, autocomplete, filtering

**Typeahead label**:
The text an item is matched by during typeahead, set explicitly or taken from the item's text content.
In keyrove, the typeahead label need not match the item's accessible name.
_Avoid_: Accessible name, search text

**Typeahead buffer**:
The typed prefix accumulated for the current typeahead match, cleared after a pause or when the root changes. An unmatched character stays in the buffer until it is cleared.
_Avoid_: Search query, search string

**Prefix mode**:
The typeahead mode in which every character extends the typeahead buffer and the destination is the first matching navigable item in the item sequence.
_Avoid_: Search mode, substring matching

**Cycle mode**:
The typeahead mode in which repeating a single character steps through matching navigable items after the focused item, continuing from the start of the item sequence. A different character extends the typeahead buffer as in prefix mode.
_Avoid_: Looping, repeat mode

**Diacritic folding**:
Typeahead matching that ignores accents and other combining marks in both the typeahead label and the typeahead buffer. Letters without a decomposition, such as ø and ß, stay distinct.
In keyrove, case is always ignored; diacritic folding is a separate setting.
_Avoid_: Accent stripping, transliteration, case folding

## Widgets

**Widget**:
An application component, such as a menu, listbox, or tree, built on one or more groups. The widget owns selection, activation, and expansion; keyrove owns only focus and roving tab stops.
_Avoid_: Component, control

**Selection**:
A widget's record of chosen items, separate from the focused item, the current item and the roving tab stop.
In keyrove, selection never follows focus on its own; a widget that wants it to updates selection after each move.
_Avoid_: Focus, highlight

**Activation**:
A widget's response to the user acting on an item, such as opening a file or toggling a branch.
In keyrove, Enter and Space stay unbound, so activation keys belong to the widget.
_Avoid_: Selection, invocation

**Tree navigation**:
List navigation through a tree widget's visible rows, with branch expansion owned by the widget. The widget marks rows inside collapsed branches as skipped items, or removes them.
In keyrove, a tree is one list, not a nested root per branch.
_Avoid_: Hierarchical navigation, tree traversal

**Branch action**:
What a tree's left or right arrow resolves to for the focused row: expand or collapse, which the widget performs, or a move to the row's first child or parent. A row's depth, read from `aria-level` or its `role="group"` ancestors, decides which rows are its first child and its parent.
In keyrove, a branch action is `treeBranch`'s, never a boundary action: a tree has no nested roots.
_Avoid_: Drill-down, tree expansion, enter, exit
