'use strict';
/**
 * YLJ006-PREVIEW-STOP-PROBE-05
 * Independent diagnostic editor extension (Creator 3.8.6).
 *
 * Listens (declaratively, via contributions.messages in package.json) for:
 *   scene:preview-stop  (candidate, existence UNVERIFIED)
 *   scene:ready         (timing reference only)
 *   scene:close         (timing reference only, NOT a preview-stop event)
 *
 * Every received message is appended synchronously as one JSON line to
 * <extension-dir>/logs/probe-log.jsonl
 *
 * Hard rules honored here:
 *  - never broadcasts scene:preview-stop (or anything else)
 *  - never calls scene/editor-preview-set-play or changePreviewPlayState
 *  - never intercepts toolbar play/pause/stop
 *  - writes only inside this extension's own directory
 */
const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, 'logs');
const LOG_FILE = path.join(LOG_DIR, 'probe-log.jsonl');
const SESSION_ID = 'probe-' + new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)
    + '-' + Math.random().toString(16).slice(2, 6);
let seq = 0;

function summarizeArgs(args) {
    return args.map((a) => {
        if (a === null || a === undefined) return String(a);
        const t = typeof a;
        if (t === 'string') return a.length > 200 ? a.slice(0, 200) + '...(truncated)' : a;
        if (t === 'number' || t === 'boolean') return a;
        try {
            const s = JSON.stringify(a);
            if (s === undefined) return '[' + t + ']';
            return s.length > 500 ? s.slice(0, 500) + '...(truncated)' : s;
        } catch (e) {
            return '[' + t + ' unserializable: ' + (e && e.message) + ']';
        }
    });
}

function record(event, args) {
    seq += 1;
    const entry = {
        seq,
        session: SESSION_ID,
        time: new Date().toISOString(),
        epochMs: Date.now(),
        event,
        args: summarizeArgs(args || []),
    };
    const line = JSON.stringify(entry) + '\n';
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });
        fs.appendFileSync(LOG_FILE, line, 'utf8');
        console.log('[YLJ006-PROBE] ' + event + ' seq=' + seq + ' session=' + SESSION_ID);
    } catch (err) {
        // Write failure must not be silent: surface in editor console and
        // try once more to leave an error record next to the log file.
        console.error('[YLJ006-PROBE] WRITE_FAILED event=' + event + ' seq=' + seq
            + ' error=' + (err && err.message) + ' logFile=' + LOG_FILE);
        try {
            fs.appendFileSync(path.join(__dirname, 'probe-write-errors.log'),
                new Date().toISOString() + ' WRITE_FAILED event=' + event
                + ' seq=' + seq + ' error=' + (err && err.message) + '\n', 'utf8');
        } catch (err2) {
            console.error('[YLJ006-PROBE] ERROR_LOG_FAILED error=' + (err2 && err2.message));
        }
    }
    return entry;
}

exports.load = function () {
    record('probe:load', ['ylj006-preview-stop-probe@1.0.0']);
};

exports.unload = function () {
    record('probe:unload', []);
};

exports.methods = {
    onScenePreviewStop(...args) {
        record('scene:preview-stop', args);
    },
    onSceneReady(...args) {
        record('scene:ready', args);
    },
    onSceneClose(...args) {
        record('scene:close', args);
    },
};
