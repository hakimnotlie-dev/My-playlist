function qrMakeField(labelText, type, placeholder) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.textContent = labelText;
    input.type = type || "text";
    input.placeholder = placeholder || "";
    label.appendChild(input);
    return label;
}