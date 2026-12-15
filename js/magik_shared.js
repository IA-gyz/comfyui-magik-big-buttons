// magik_shared.js
// Shared frontend helpers for the Magik Big Buttons widgets.
// Imported by magik_big_integer_widget.js and magik_toggle_widget.js.

import { app } from "../../scripts/app.js";

/**
 * Forward a wheel event to the LiteGraph canvas so zoom keeps working while
 * hovering custom DOM widgets. Falls back to re-dispatching a synthetic
 * WheelEvent on the canvas element when processMouseWheel is unavailable.
 */
export function forwardWheelToLiteGraph(e) {
    const canvas = app.canvas;
    if (!canvas) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof canvas.processMouseWheel === "function") {
        canvas.processMouseWheel(e);
        return;
    }
    const canvasEl = canvas.canvas;
    if (!canvasEl) return;
    canvasEl.dispatchEvent(new WheelEvent("wheel", {
        deltaX: e.deltaX, deltaY: e.deltaY, deltaZ: e.deltaZ,
        deltaMode: e.deltaMode,
        clientX: e.clientX, clientY: e.clientY,
        screenX: e.screenX, screenY: e.screenY,
        ctrlKey: e.ctrlKey, shiftKey: e.shiftKey,
        altKey: e.altKey, metaKey: e.metaKey,
        bubbles: true, cancelable: true, composed: true,
    }));
}

/** Middle-mouse drag passthrough: hand the event to the canvas for panning. */
export function maybeStartCanvasPan(e) {
    if (e.button !== 1) return;
    const canvas = app.canvas;
    if (!canvas || typeof canvas.processMouseDown !== "function") return;
    e.preventDefault();
    e.stopPropagation();
    canvas.processMouseDown(e);
}

/** Darken a #rrggbb hex color by the given factor (0..1). */
export function darkenHexColor(color, factor) {
    const hex = color.replace('#', '');
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) * (1 - factor));
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) * (1 - factor));
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) * (1 - factor));
    return `#${Math.round(r).toString(16).padStart(2, '0')}${Math.round(g).toString(16).padStart(2, '0')}${Math.round(b).toString(16).padStart(2, '0')}`;
}

/** Create a hidden modal overlay div. The caller appends it to document.body. */
export function createModalOverlay(className) {
    const overlay = document.createElement("div");
    overlay.className = className;
    return overlay;
}

/** Create a label + input row for a settings modal. */
export function createModalRow(rowClassName, labelText, input) {
    const row = document.createElement("div");
    row.className = rowClassName;
    const label = document.createElement("label");
    label.textContent = labelText;
    row.appendChild(label);
    row.appendChild(input);
    return row;
}

/**
 * Create the Cancel/Save button row of a settings modal.
 * Returns { buttons, saveBtn, cancelBtn } for the caller to wire up.
 */
export function createModalButtons(buttonsClassName, buttonClassName) {
    const buttons = document.createElement("div");
    buttons.className = buttonsClassName;
    const saveBtn = document.createElement("button");
    saveBtn.className = `${buttonClassName} save`;
    saveBtn.textContent = "Save";
    const cancelBtn = document.createElement("button");
    cancelBtn.className = buttonClassName;
    cancelBtn.textContent = "Cancel";
    buttons.appendChild(cancelBtn);
    buttons.appendChild(saveBtn);
    return { buttons, saveBtn, cancelBtn };
}