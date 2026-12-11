function qrSafeJs(value) {
    return value
        .replace(/\\/g, '\\\\')
        .replace(/\"/g, '\\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\`/g, '\\`');
}