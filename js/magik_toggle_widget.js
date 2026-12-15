import { app } from "../../scripts/app.js";
import {
    forwardWheelToLiteGraph,
    maybeStartCanvasPan,
    darkenHexColor,
    createModalOverlay,
    createModalRow,
    createModalButtons,
} from "./magik_shared.js";

const MagikToggleExtension = {
    name: "Magik.Toggle.UI",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "Magik.Toggle") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;

            nodeType.prototype.onNodeCreated = function () {
                onNodeCreated?.apply(this, arguments);

                // Purple node background, transparent title
                this.bgcolor = "purple";
                this.color = "transparent";

                // Find the original boolean widget
                const valueWidget = this.widgets.find(w => w.name === "value");
                valueWidget.hidden = true;

                // Initialize properties
                this.properties = this.properties || {};
                this.properties.title = this.properties.title || "";
                this.properties.color_on = this.properties.color_on || "#00ff88";
                this.properties.color_off = this.properties.color_off || "#ff4444";
                this.properties.style = this.properties.style || "switch";
                this.properties.on_text = this.properties.on_text || "ON";
                this.properties.off_text = this.properties.off_text || "OFF";

                // Set an initial size (assign directly: the LiteGraph
                // constructor pre-sets a default size, so `||` would never
                // apply; saved workflows restore their size via onConfigure)
                this.size = [750, 500];

                // --- UI Construction ---
                const wrapper = document.createElement("div");
                wrapper.className = "magik-toggle-wrapper";
                wrapper.style.position = 'absolute';
                wrapper.style.top = '0';
                wrapper.style.left = '0';
                wrapper.style.width = '100%';
                wrapper.style.height = '100%';
                wrapper.style.display = 'flex';
                wrapper.style.flexDirection = 'column'; // changed to column
                wrapper.style.alignItems = 'center';
                wrapper.style.justifyContent = 'flex-start'; // items from top
                wrapper.style.background = 'transparent';
                wrapper.style.pointerEvents = 'none';

                // Load the external stylesheet (includes the local Orbitron @font-face).
                // Relative font URLs resolve against this CSS file's location.
                const cssLink = document.createElement("link");
                cssLink.rel = "stylesheet";
                cssLink.type = "text/css";
                cssLink.href = new URL("./magik_toggle_widget.css", import.meta.url).href;
                document.head.appendChild(cssLink);

                // Header row with settings button and title
                const header = document.createElement("div");
                header.className = "magik-toggle-header";
                header.style.pointerEvents = 'none';

                const settingsBtn = document.createElement("button");
                settingsBtn.className = "magik-toggle-settings-btn";
                settingsBtn.innerHTML = "⚙";
                this.settingsBtn = settingsBtn;

                const titleDisplay = document.createElement("div");
                titleDisplay.className = "magik-toggle-title";
                titleDisplay.textContent = this.properties.title;

                header.appendChild(settingsBtn);
                header.appendChild(titleDisplay);

                // Toggle element (will be populated later)
                const toggleElement = document.createElement("div");
                this.updateToggleStyle(toggleElement);

                wrapper.appendChild(header);
                wrapper.appendChild(toggleElement);

                // Add DOM widget
                const domWidget = this.addDOMWidget("magik_toggle_ui", "div", wrapper, { serialize: false });
                domWidget.element.style.pointerEvents = 'none';
                domWidget.wrapper = wrapper;

                // Make the node's container the positioning context for the settings button (already in header)
                domWidget.element.style.position = 'relative';

                // ResizeObserver to adapt toggle size to container (updated)
                const updateToggleLayout = () => {
                    const container = domWidget.element;
                    const w = container.clientWidth;
                    const h = container.clientHeight;
                    if (w === 0 || h === 0) return;

                    // Settings button size
                    const btnSize = Math.max(20, Math.min(4000, Math.min(w, h) * 0.1));
                    settingsBtn.style.width = btnSize + 'px';
                    settingsBtn.style.height = btnSize + 'px';
                    settingsBtn.style.fontSize = (btnSize * 0.6) + 'px';

                    // Title font size proportional to button
                    const titleFontSize = btnSize * 0.5;
                    titleDisplay.style.fontSize = titleFontSize + 'px';
                    titleDisplay.style.lineHeight = btnSize + 'px';

                    // Header height (button height + padding)
                    const headerHeight = btnSize + 10; // 5px padding top/bottom

                    // Available height for toggle = total height minus header
                    const availableHeight = h - headerHeight;
                    const availableWidth = w;

                    // Toggle sizing (using 90% of available space)
                    const maxW = availableWidth * 0.9;
                    const maxH = availableHeight * 0.9;

                    let toggleWidth, toggleHeight, handleSize, fontSize;

                    if (this.properties.style === "switch") {
                        toggleHeight = Math.min(maxH, maxW / 2);
                        toggleWidth = toggleHeight * 2;
                        handleSize = toggleHeight * 0.8;
                        fontSize = toggleHeight * 0.25;
                    } else if (this.properties.style === "button") {
                        toggleHeight = Math.min(maxH, maxW / 2.5);
                        toggleWidth = toggleHeight * 2.5;
                        fontSize = toggleHeight * 0.4;
                    } else { // checkbox
                        toggleHeight = Math.min(maxH, maxW);
                        toggleWidth = toggleHeight;
                        fontSize = toggleHeight * 0.5;
                    }

                    toggleElement.style.width = toggleWidth + 'px';
                    toggleElement.style.height = toggleHeight + 'px';

                    // Switch-specific adjustments
                    if (this.properties.style === "switch") {
                        const handle = toggleElement.querySelector('.toggle-switch-handle');
                        const onText = toggleElement.querySelector('.toggle-switch-text.on-text');
                        const offText = toggleElement.querySelector('.toggle-switch-text.off-text');

                        if (handle) {
                            handle.style.width = handleSize + 'px';
                            handle.style.height = handleSize + 'px';
                            handle.style.top = (toggleHeight - handleSize) / 2 + 'px';
                            const isOn = valueWidget.value;
                            handle.style.left = isOn ? (toggleWidth - handleSize - 6) + 'px' : '6px';
                        }
                        if (onText) {
                            onText.style.fontSize = fontSize + 'px';
                            onText.style.left = '10px';
                        }
                        if (offText) {
                            offText.style.fontSize = fontSize + 'px';
                            offText.style.right = '10px';
                        }
                    } else if (this.properties.style === "button") {
                        toggleElement.style.fontSize = fontSize + 'px';
                    } else if (this.properties.style === "checkbox") {
                        const check = toggleElement.querySelector('.toggle-checkbox-check');
                        if (check) {
                            check.style.fontSize = fontSize + 'px';
                        }
                    }
                };

                this._resizeObserver = new ResizeObserver(() => {
                    updateToggleLayout();
                });
                this._resizeObserver.observe(domWidget.element);

                // Modal for Settings
                const modalOverlay = createModalOverlay("magik-toggle-modal-overlay");
                const modal = this.buildModal(modalOverlay);
                document.body.appendChild(modalOverlay);

                // Logic and Event Handling
                const updateToggleVisuals = () => {
                    const isOn = valueWidget.value;
                    const color = isOn ? this.properties.color_on : this.properties.color_off;
                    wrapper.style.setProperty("--toggle-color", color);

                    const darkColor = darkenHexColor(color, 0.3);
                    wrapper.style.setProperty("--toggle-color-dark", darkColor);

                    if (this.properties.style === "switch") {
                        toggleElement.classList.toggle("on", isOn);
                        const handle = toggleElement.querySelector('.toggle-switch-handle');
                        if (handle) {
                            const toggleWidth = parseFloat(toggleElement.style.width);
                            const handleSize = parseFloat(handle.style.width);
                            if (!isNaN(toggleWidth) && !isNaN(handleSize)) {
                                handle.style.left = isOn ? (toggleWidth - handleSize - 6) + 'px' : '6px';
                            }
                        }
                    } else if (this.properties.style === "button") {
                        toggleElement.classList.toggle("on", isOn);
                        toggleElement.textContent = isOn ? this.properties.on_text : this.properties.off_text;
                    } else if (this.properties.style === "checkbox") {
                        toggleElement.classList.toggle("on", isOn);
                    }
                };

                const toggleValue = () => {
                    valueWidget.value = !valueWidget.value;
                    valueWidget.callback?.(valueWidget.value);
                    updateToggleVisuals();
                };

                const updateAllVisuals = () => {
                    titleDisplay.textContent = this.properties.title;
                    this.updateToggleStyle(toggleElement);
                    updateToggleLayout();
                    updateToggleVisuals();
                };

                toggleElement.addEventListener("click", (e) => {
                    toggleValue();
                    e.preventDefault();
                    e.stopPropagation();
                });

                settingsBtn.addEventListener("click", (e) => {
                    modal.show();
                    modalOverlay.style.display = "flex";
                    e.preventDefault();
                    e.stopPropagation();
                });

                // Canvas pan/zoom passthrough: let wheel and middle-mouse
                // drag still reach the LiteGraph canvas when hovering the
                // toggle control, same pattern as Magik Mega Panel.
                wrapper.addEventListener("wheel", forwardWheelToLiteGraph, { passive: false });
                wrapper.addEventListener("pointerdown", maybeStartCanvasPan);

                updateAllVisuals();

                // Store references
                this.syncToggleUI = updateAllVisuals;
                this.toggleElement = toggleElement;
                this.valueWidget = valueWidget;
                this.wrapper = wrapper;
                this.titleDisplay = titleDisplay;
            };

            // Helper: update toggle style (unchanged)
            nodeType.prototype.updateToggleStyle = function(toggleElement) {
                toggleElement.className = "";
                toggleElement.innerHTML = "";

                if (this.properties.style === "switch") {
                    toggleElement.className = "toggle-switch";

                    const handle = document.createElement("div");
                    handle.className = "toggle-switch-handle";

                    const onText = document.createElement("div");
                    onText.className = "toggle-switch-text on-text";
                    onText.textContent = this.properties.on_text;

                    const offText = document.createElement("div");
                    offText.className = "toggle-switch-text off-text";
                    offText.textContent = this.properties.off_text;

                    toggleElement.appendChild(handle);
                    toggleElement.appendChild(onText);
                    toggleElement.appendChild(offText);

                } else if (this.properties.style === "button") {
                    toggleElement.className = "toggle-button";
                    toggleElement.textContent = this.properties.off_text;

                } else if (this.properties.style === "checkbox") {
                    toggleElement.className = "toggle-checkbox";

                    const check = document.createElement("div");
                    check.className = "toggle-checkbox-check";
                    check.innerHTML = "✓";

                    toggleElement.appendChild(check);
                }
            };

            // Helper: build settings modal
            nodeType.prototype.buildModal = function(overlay) {
                const modal = document.createElement("div");
                modal.className = "magik-toggle-modal";

                const title = document.createElement("div");
                title.className = "magik-toggle-modal-title";
                title.textContent = "Toggle Settings";
                modal.appendChild(title);

                const createRow = (labelText, input) =>
                    createModalRow("magik-toggle-modal-row", labelText, input);

                const titleInput = document.createElement("input");
                const onTextInput = document.createElement("input");
                const offTextInput = document.createElement("input");
                const colorOnInput = document.createElement("input");
                colorOnInput.type = "color";
                const colorOffInput = document.createElement("input");
                colorOffInput.type = "color";

                const styleSelect = document.createElement("select");
                ["switch", "button", "checkbox"].forEach(style => {
                    const option = document.createElement("option");
                    option.value = style;
                    option.textContent = style.charAt(0).toUpperCase() + style.slice(1);
                    styleSelect.appendChild(option);
                });

                modal.appendChild(createRow("Title:", titleInput));
                modal.appendChild(createRow("Style:", styleSelect));
                modal.appendChild(createRow("ON Text:", onTextInput));
                modal.appendChild(createRow("OFF Text:", offTextInput));
                modal.appendChild(createRow("ON Color:", colorOnInput));
                modal.appendChild(createRow("OFF Color:", colorOffInput));

                const { buttons, saveBtn, cancelBtn } = createModalButtons(
                    "magik-toggle-modal-buttons",
                    "magik-toggle-modal-button"
                );
                modal.appendChild(buttons);
                overlay.appendChild(modal);

                const hide = () => overlay.style.display = "none";
                const show = () => {
                    titleInput.value = this.properties.title;
                    styleSelect.value = this.properties.style;
                    onTextInput.value = this.properties.on_text;
                    offTextInput.value = this.properties.off_text;
                    colorOnInput.value = this.properties.color_on;
                    colorOffInput.value = this.properties.color_off;
                };

                cancelBtn.addEventListener("click", hide);
                overlay.addEventListener("click", (e) => { if (e.target === overlay) hide(); });
                saveBtn.addEventListener("click", () => {
                    this.properties.title = titleInput.value;
                    this.properties.style = styleSelect.value;
                    this.properties.on_text = onTextInput.value;
                    this.properties.off_text = offTextInput.value;
                    this.properties.color_on = colorOnInput.value;
                    this.properties.color_off = colorOffInput.value;
                    this.syncToggleUI();
                    hide();
                });

                return { show, hide };
            };

            // Clean up observer on node removal
            const onRemoved = nodeType.prototype.onRemoved;
            nodeType.prototype.onRemoved = function () {
                if (this._resizeObserver) {
                    this._resizeObserver.disconnect();
                    delete this._resizeObserver;
                }
                onRemoved?.apply(this, arguments);
            };

            // Serialization hook
            const onConfigure = nodeType.prototype.onConfigure;
            nodeType.prototype.onConfigure = function(info) {
                onConfigure?.apply(this, arguments);
                if (this.syncToggleUI) {
                    this.syncToggleUI();
                }
            };
        }
    }
};

app.registerExtension(MagikToggleExtension);
