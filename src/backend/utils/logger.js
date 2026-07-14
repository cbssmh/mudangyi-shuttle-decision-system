function log(level, event, message, metadata = undefined) {
    const entry = {
        level,
        event,
        message,
        timestamp: new Date().toISOString()
    };

    if (metadata && Object.keys(metadata).length > 0) {
        entry.metadata = metadata;
    }

    const line = JSON.stringify(entry);

    if (level === 'error') {
        console.error(line);
        return;
    }

    if (level === 'warn') {
        console.warn(line);
        return;
    }

    console.log(line);
}

module.exports = {
    info: (event, message, metadata) => log('info', event, message, metadata),
    warn: (event, message, metadata) => log('warn', event, message, metadata),
    error: (event, message, metadata) => log('error', event, message, metadata)
};
