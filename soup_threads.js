// Name: Threads
// ID: soupThreads
// Description: Take full control of the sequencer so you can fix all of those pesky one-frame-off bugs.
// By: soup
// License: MIT

// GitHub repo: https://github.com/the-can-of-soup/pm_threads



// TO-DO
//
// - EPIC THREADS BLOCK SHAPE
// - Test async blocks to make sure what I have written in the reference manual about `STATUS_PROMISE_WAIT` is correct
// - Make compat atomic loops (atomic "for" loops for looping through arrays, objects, sets, etc.)
// - Yell at @jwklong until they fix the lip that is happening in the `builder` block and the wrongly positioned arrows in dropdown textboxes with custom block shape addon enabled
// - Make all blocks compiled
// - Use block switcher API to allow right click switch block addon to switch between vanilla and atomic loops
// - Add step counter blocks

// NOTES
//
// graphics-updated is stored in `runtime.redrawRequested`.
//
// Sequencer: https://github.com/PenguinMod/PenguinMod-Vm/blob/develop/src/engine/sequencer.js
// Specifically look at `stepThreads()` which executes ticks until the stage should be redrawn.
//
// Threads: https://github.com/PenguinMod/PenguinMod-Vm/blob/develop/src/engine/thread.js
// Runtime: https://github.com/PenguinMod/PenguinMod-Vm/blob/develop/src/engine/runtime.js
//
// `util` (the second parameter to block functions): https://github.com/PenguinMod/PenguinMod-Vm/blob/develop/src/engine/block-utility.js



(function(Scratch) {
  'use strict';

  const vm = Scratch.vm;
  const runtime = vm.runtime;
  const RawThreadType = vm.exports.Thread;

  let jwArray;
  let jwTargets;

  // Copied from pmControlsExpansion
  const AsyncIcon = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZlcnNpb249IjEuMSIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHByZXNlcnZlQXNwZWN0UmF0aW89Im5vbmUiIHg9IjBweCIgeT0iMHB4IiB3aWR0aD0iMjRweCIgaGVpZ2h0PSIyNHB4IiB2aWV3Qm94PSIwIDAgMjQgMjQiPgo8ZGVmcz4KPGcgaWQ9IkxheWVyMV8wX0ZJTEwiPgo8cGF0aCBmaWxsPSIjMDAwMDAwIiBmaWxsLW9wYWNpdHk9IjAuNDQ3MDU4ODIzNTI5NDExOCIgc3Ryb2tlPSJub25lIiBkPSIKTSAxMi4xIDEuNTUKUSAxMS41MTU0Mjk2ODc1IDEuNDk5NjA5Mzc1IDEwLjk1IDIuMTUKTCA3LjMgNi4xClEgNi42ODcxMDkzNzUgNi41NjI1IDYuNyA3LjIgNi43MjUgOC43NzUxOTUzMTI1IDguMyA4Ljc1CkwgOS4yNSA4Ljc1ClEgOS42MTA1NDY4NzUgMTIuMjU2MDU0Njg3NSA5LjI1IDE1LjMKTCA4LjEgMTUuMjUKUSA3LjE1MzkwNjI1IDE1LjI3MTY3OTY4NzUgNi44IDE2IDYuNjc2MzY3MTg3NSAxNi4yNjY3OTY4NzUgNi42NSAxNi42NSA2LjYxMjY5NTMxMjUgMTcuMTY3MTg3NSA3LjIgMTcuODUKTCAxMC45NSAyMS45ClEgMTEuNDQxMjEwOTM3NSAyMi42NTE5NTMxMjUgMTIuMSAyMi41NSAxMi42MDkxNzk2ODc1IDIyLjY0NDcyNjU2MjUgMTMuMiAyMi4wNQpMIDEzLjIgMjIuMDUgMTcuMDUgMTcuOQpRIDE3LjU1ODc4OTA2MjUgMTcuNDY4OTQ1MzEyNSAxNy41IDE2LjkgMTcuNTI1IDE1LjMyNDgwNDY4NzUgMTUuOTUgMTUuMwpMIDE0LjggMTUuMwpRIDE0LjUyODMyMDMxMjUgMTIuMTIxNjc5Njg3NSAxNC44NSA4LjgKTCAxNi4xNSA4LjgKUSAxNy4xOTg0Mzc1IDguODI4NzEwOTM3NSAxNy40NSA3LjkgMTcuNTIzNjMyODEyNSA3Ljc1MTE3MTg3NSAxNy41IDcuNiAxNy41MjUgNy41NSAxNy41IDcuNDUgMTcuNTQ3NDYwOTM3NSA2Ljg0NDUzMTI1IDE3LjA1IDYuMjUKTCAxMy4yIDIuMgpRIDEyLjc1NTA3ODEyNSAxLjQ5ODI0MjE4NzUgMTIuMSAxLjU1IFoiLz4KPC9nPgoKPGcgaWQ9IkxheWVyMF8wX0ZJTEwiPgo8cGF0aCBmaWxsPSIjRkZGRkZGIiBzdHJva2U9Im5vbmUiIGQ9IgpNIDE2LjM1IDYuODUKTCAxMi40NSAyLjc1ClEgMTIuMyAyLjUgMTIuMSAyLjUgMTEuOSAyLjUgMTEuNyAyLjc1CkwgNy44NSA2Ljg1ClEgNy42NSA3IDcuNjUgNy4yIDcuNjUgNy44NSA4LjMgNy44NQpMIDEwLjEgNy44NQpRIDEwLjY1IDEyLjQgMTAuMSAxNi4yNQpMIDguMSAxNi4yClEgNy43NSAxNi4yIDcuNjUgMTYuNSA3LjYgMTYuNTUgNy42IDE2LjY1IDcuNiAxNi45IDcuOSAxNy4yNQpMIDExLjc1IDIxLjQKUSAxMS45IDIxLjY1IDEyLjEgMjEuNjUgMTIuMyAyMS42NSAxMi41NSAyMS40CkwgMTYuNCAxNy4yNQpRIDE2LjYgMTcuMSAxNi42IDE2LjkgMTYuNiAxNi4yNSAxNS45NSAxNi4yNQpMIDE0IDE2LjI1ClEgMTMuNSAxMi4xNSAxNCA3LjkKTCAxNi4xNSA3LjkKUSAxNi41IDcuOSAxNi42IDcuNiAxNi42IDcuNTUgMTYuNiA3LjQ1IDE2LjYgNy4xNSAxNi4zNSA2Ljg1IFoiLz4KPC9nPgo8L2RlZnM+Cgo8ZyBpZD0iTGF5ZXJfMyI+CjxnIHRyYW5zZm9ybT0ibWF0cml4KCAxLCAwLCAwLCAxLCAwLDApICI+Cjx1c2UgeGxpbms6aHJlZj0iI0xheWVyMV8wX0ZJTEwiLz4KPC9nPgo8L2c+Cgo8ZyBpZD0iYXN5bmNfc3ZnIj4KPGcgdHJhbnNmb3JtPSJtYXRyaXgoIDEsIDAsIDAsIDEsIDAsMCkgIj4KPHVzZSB4bGluazpocmVmPSIjTGF5ZXIwXzBfRklMTCIvPgo8L2c+CjwvZz4KPC9zdmc+Cg==';

  const LoopIcon = './static/blocks-media/repeat.svg';
  const BlueFlagIcon = './static/blocks-media/blue-flag.svg';

  function spanUnsafe(text) {
    // Copied from jwArray/jwVector under the name "span"

    let el = document.createElement('span');
    el.innerHTML = text;
    el.style.display = 'hidden';
    el.style.whiteSpace = 'nowrap';
    el.style.width = '100%';
    el.style.textAlign = 'center';
    return el;
  }

  function escapeHTML(unsafe) {
    // Copied from jwTargets

    return unsafe
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // Copied from: https://github.com/PenguinMod/PenguinMod-Vm/blob/develop/src/util/uid.js
  const soup_ = '!#%()*+,-./:;=?@[]^_`{|}~' +
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const uid = function () {
    const length = 20;
    const soupLength = soup_.length;
    const id = [];
    for (let i = 0; i < length; i++) {
      id[i] = soup_.charAt(Math.random() * soupLength);
    }
    return id.join('');
  };

  let nullThreadWrapperPointer = {};

  class ThreadType {
    customId = 'soupThread';

    thread = null;
    monitorUpToDate = true;
    lastMonitorState = null;

    static serialize(thread) {
      return [];
    }

    static unserialize(serializedThread) {
      return new ThreadType(); // Maybe make threads serializable at some point
    }

    static toThread(thread) {
      if (thread instanceof ThreadType) {
        return thread;
      } else if (thread instanceof RawThreadType) {
        return new ThreadType(thread);
      }
      return new ThreadType();
    }

    constructor(thread = null) {
      this.thread = thread;

      if (this.thread === null) {

        // Use existing wrapper if possible
        if ('soupThreadWrapper' in nullThreadWrapperPointer) {
          return nullThreadWrapperPointer.soupThreadWrapper;
        }
        nullThreadWrapperPointer.soupThreadWrapper = this;

      } else {

        // Use existing wrapper if possible
        if ('soupThreadWrapper' in this.thread) {
          return this.thread.soupThreadWrapper;
        }
        this.thread.soupThreadWrapper = this;

        if (!('soupThreadId' in this.thread)) {
          this.thread.soupThreadId = uid();
        }
        if (!('soupThreadVariables' in this.thread)) {
          this.thread.soupThreadVariables = new Map();
        }

      }
    }

    getHeader() {
      if (this.thread === null) {
        return `Null thread`;
      }
      let result = '';
      result += ThreadStatus[this.thread.status];
      if (this.thread.status === RawThreadType.STATUS_PAUSED) {
        result += `<${ThreadStatus[this.thread.originalStatus]}>`;
      }
      if (this.isLimbo(false)) {
        result += ` (limbo)`;
      }
      if (this.thread.stackClick) {
        result += ` clicked`;
      }
      if (this.thread.updateMonitor) {
        result += ` monitor`;
      }
      result += ` thread`;
      try {
        result += ` in ${this.thread.target.sprite.name}`;
      } catch {
        return result;
      }
      if (!this.thread.target.isOriginal) {
        result += ` (clone)`;
      }
      return result;
    }

    toString() {
      return `Thread ${this.getId()}`;
    }

    toJSON() {
      if (this.thread === null) {
        return null;
      }

      return {
        id: this.getId(),
        targetId: this.thread.target.id,
        status: this.thread.status,
        originalStatus: this.getUnpausedStatus(),
        isLimbo: this.isLimbo(false),
        isAlive: this.isAlive(false),
        isExitedNaturally: this.isExitedNaturally(false),
        isKilled: this.isKilled(false),
        isOrphaned: this.isOrphaned(),
        isMonitor: this.thread.updateMonitor,
        isExecutableHat: this.thread.executableHat,
        isStackClick: this.thread.stackClick,
        variables: Object.fromEntries(this.thread.soupThreadVariables), // appears to be fine if method names in Object.prototype are keys in the map here?
      };
    }

    toShortString() {
      if (this.thread === null) {
        return `Thread<Null>`;
      }
      try {
        return `Thread<${escapeHTML(this.thread.target.sprite.name)}>`;
      } catch {
        return `Thread<Unknown>`;
      }
    }

    toReporterContent() {
      let content = '';

      content += `<span style="white-space: normal;">`;

      content += escapeHTML(this.getHeader());
      let label = this.getLabel();
      if (label !== undefined) {
        content += `<br><i>${escapeHTML(label)}</i>`;
      }
      content += `<br><small style="font-family: Consolas, 'Courier New', monospace;">${escapeHTML(this.getId())}</small>`;

      content += `</span>`;

      return spanUnsafe(content);
    }

    toMonitorContent() {
      this.monitorUpToDate = true;
      return this.toReporterContent();
    }

    toListItem() {
      let label = this.getLabel();

      let content = '';

      content += `<span style="white-space: nowrap;">`;

      content += `<small style="font-family: Consolas, 'Courier New', monospace;">${escapeHTML(this.getId())}</small>`;
      if (label !== undefined) {
        content += ` <i>${escapeHTML(label)}</i>`;
      }
      content += ` ${escapeHTML(this.getHeader())}`;

      content += `</span>`;

      this.monitorUpToDate = true;
      return spanUnsafe(content);
    }

    getNewMonitorState() {
      // When adding or removing keys, also add or remove the corresponding check(s)
      // in `monitorStatesEqual`.

      if (this.thread === null) {
        return {
          id: this.getId(), // "undefined"
        };
      }

      return {
        id: this.getId(),
        label: this.getLabel(),
        status: this.thread.status,
        originalStatus: this.thread.originalStatus,
        isStackClick: this.thread.stackClick,
        isMonitor: this.thread.updateMonitor,
        spriteName: this.thread.target.sprite.name,
        isLimbo: this.isLimbo(false),
      };
    }

    static monitorStatesEqual(a, b) {
      if (a === null || b === null) {
        return a === null && b === null;
      }

      // These keys are defined in `getNewMonitorState` and may be `undefined`.
      return true
        && a.id === b.id
        && a.label === b.label
        && a.status === b.status
        && a.originalStatus === b.originalStatus
        && a.isStackClick === b.isStackClick
        && a.isMonitor === b.isMonitor
        && a.spriteName === b.spriteName
        && a.isLimbo === b.isLimbo
        && true;
    }

    get _monitorUpToDate() {
      // Will return true until the thread monitor should update, after which this
      // will return false until `toMonitorContent` or `toListItem` is called.
      // Initializes to true.

      // Leave unchanged if already false; waiting for `toMonitorContent` or `toListItem`.
      if (!this.monitorUpToDate) {
        return this.monitorUpToDate;
      }

      let newMonitorState = this.getNewMonitorState();
      this.monitorUpToDate = ThreadType.monitorStatesEqual(newMonitorState, this.lastMonitorState);
      this.lastMonitorState = newMonitorState;

      return this.monitorUpToDate;
    }

    jwArrayHandler() {
      return escapeHTML(this.toShortString());
    }

    dogeiscutObjectHandler() {
      let label = this.getLabel();

      let content = '';

      content += `<span style="white-space: nowrap;">`;

      content += `<small style="font-family: Consolas, 'Courier New', monospace;">${escapeHTML(this.getId())}</small>`;
      if (label !== undefined) {
        content += ` <i>${escapeHTML(label)}</i>`;
      }
      content += ` ${escapeHTML(this.getHeader())}`;

      content += `</span>`;

      return content;
    }

    toListEditor() {
      // Should never change after the thread object is constructed.
      // Does not need to be escaped.
      return `Thread ${this.getId()}`;
    }

    fromListEditor(edit) {
      if (edit === this.toListEditor()) {
        return this;
      }
      return edit;
    }

    static deadThreadWasKilled(rawThread) {
      // Should only be used if the thread is known to be dead.

      // Thread is considered killed if its status is not "completed"
      // because dead threads are only not "completed" if they are
      // in limbo.
      return rawThread.isKilled || rawThread.status !== RawThreadType.STATUS_DONE;
    }

    deadThreadWasKilled() {
      return ThreadType.deadThreadWasKilled(this.thread);
    }

    getId() {
      if (this.thread === null) {
        return 'undefined';
      }
      return this.thread.soupThreadId;
    }

    static getUnpausedStatus(rawThread) {
      return rawThread.status === RawThreadType.STATUS_PAUSED ? rawThread.originalStatus : rawThread.status;
    }

    getUnpausedStatus() {
      return ThreadType.getUnpausedStatus(this.thread);
    }

    getLabel() {
      if (this.thread === null) {
        return undefined;
      }

      let variables = this.thread.soupThreadVariables;
      return variables.has('__label__') ? Scratch.Cast.toString(variables.get('__label__')) : undefined;
    }

    static isLimbo(rawThread, orphanedCurrentThreadIsNotAlive = false) {
      // Limbo is when a dead thread's status is not STATUS_DONE.
      // `orphanedCurrentThreadIsNotAlive` disables the override that makes the active thread considered alive even if orphaned.

      // Returns true if:
      //
      // - The thread is orphaned (not in the threads list) (it is dead unless it is active).
      // - Not all of:
      //   - The thread is the active thread.*
      //   - `orphanedCurrentThreadIsNotAlive` is false.
      // - The thread's unpaused status is not STATUS_DONE.
      //
      // *This is false if this is a predicate step.
      //
      // Note: the case where dead threads are in the threads list are not considered,
      // as those threads always have status STATUS_DONE.

      return ThreadType.getUnpausedStatus(rawThread) !== RawThreadType.STATUS_DONE && ThreadType.isOrphaned(rawThread)
        && !(!orphanedCurrentThreadIsNotAlive && rawThread === runtime.sequencer.activeThread);
    }

    isLimbo(orphanedCurrentThreadIsNotAlive = false) {
      if (this.thread === null) {
        return false;
      }

      return ThreadType.isLimbo(this.thread, orphanedCurrentThreadIsNotAlive);
    }

    static isOrphaned(rawThread) {
      // Returns true if:
      //
      // - The thread is not in the threads list (it died this tick if its status is STATUS_DONE).

      return !runtime.threads.includes(rawThread);
    }

    isOrphaned() {
      if (this.thread === null) {
        return false;
      }

      return ThreadType.isOrphaned(this.thread);
    }

    static isAlive(rawThread, orphanedCurrentThreadIsNotAlive = false) {
      // `orphanedCurrentThreadIsNotAlive` disables the override that makes the active thread considered alive even if orphaned.

      // Returns true if:
      //
      // - The thread is in the threads list (it died this tick if its status is STATUS_DONE).
      // - The thread's status is not STATUS_DONE.
      // OR
      // - The thread is the active thread.*
      // - The thread is orphaned.
      // - `orphanedCurrentThreadIsNotAlive` is false.
      //
      // *This is false if this is a predicate step.

      const orphaned = ThreadType.isOrphaned(rawThread);
      return (rawThread.status !== RawThreadType.STATUS_DONE && !orphaned)
        || (!orphanedCurrentThreadIsNotAlive && orphaned && rawThread === runtime.sequencer.activeThread);
    }

    isAlive(orphanedCurrentThreadIsNotAlive = false) {
      if (this.thread === null) {
        return false;
      }

      return ThreadType.isAlive(this.thread, orphanedCurrentThreadIsNotAlive);
    }

    static isExitedNaturally(rawThread, orphanedCurrentThreadIsNotAlive = false) {
      // `orphanedCurrentThreadIsNotAlive` disables the override that makes the active thread considered alive even if orphaned.

      // Returns true if:
      //
      // - The thread is orphaned (not in the threads list) (it is dead unless it is active).
      // - The thread was not killed (as defined in `deadThreadWasKilled()`).
      // - Not all of:
      //   - The thread is the active thread.*
      //   - `orphanedCurrentThreadIsNotAlive` is false.
      // OR
      // - The thread is in the threads list (it died this tick if its status is STATUS_DONE).
      // - The thread's status is STATUS_DONE.
      // - The thread's `isKilled` property is `false`.
      //
      // *This is false if this is a predicate step.

      let orphaned = ThreadType.isOrphaned(rawThread);
      if (!orphaned) {
        return rawThread.status === RawThreadType.STATUS_DONE && !rawThread.isKilled;
      }
      return !ThreadType.deadThreadWasKilled(rawThread) && !(!orphanedCurrentThreadIsNotAlive && rawThread === runtime.sequencer.activeThread);
    }

    isExitedNaturally(orphanedCurrentThreadIsNotAlive = false) {
      if (this.thread === null) {
        return false;
      }

      return ThreadType.isExitedNaturally(this.thread, orphanedCurrentThreadIsNotAlive);
    }

    static isKilled(rawThread, orphanedCurrentThreadIsNotAlive = false) {
      // `orphanedCurrentThreadIsNotAlive` disables the override that makes the active thread considered alive even if orphaned.

      // Returns true if:
      //
      // - The thread is orphaned (not in the threads list) (it is dead unless it is active).
      // - The thread was killed (as defined in `deadThreadWasKilled()`).
      // - Not all of:
      //   - The thread is the active thread.*
      //   - `orphanedCurrentThreadIsNotAlive` is false.
      // OR
      // - The thread is in the threads list (it died this tick if its status is STATUS_DONE).
      // - The thread's status is STATUS_DONE.
      // - The thread's `isKilled` property is `true`.
      //
      // *This is false if this is a predicate step.

      let orphaned = ThreadType.isOrphaned(rawThread);
      if (!orphaned) {
        return rawThread.status === RawThreadType.STATUS_DONE && rawThread.isKilled;
      }
      return ThreadType.deadThreadWasKilled(rawThread) && !(!orphanedCurrentThreadIsNotAlive && rawThread === runtime.sequencer.activeThread);
    }

    isKilled(orphanedCurrentThreadIsNotAlive = false) {
      if (this.thread === null) {
        return false;
      }

      return ThreadType.isKilled(this.thread, orphanedCurrentThreadIsNotAlive);
    }
  }

  const Thread = {
    Type: ThreadType,
    Block: {
        blockType: Scratch.BlockType.REPORTER,
        // blockShape: Scratch.BlockShape.ARROW,
        // blockShape: 'soupThreads-wave',
        // blockShape: 'soupThreads-flag',
        blockShape: 'soupThreads-thread',
        forceOutputType: 'soupThread',
        disableMonitor: true,
    },
    Argument: {
        // shape: Scratch.BlockShape.ARROW,
        // shape: 'soupThreads-wave',
        // shape: 'soupThreads-flag',
        shape: 'soupThreads-thread',
        check: ['soupThread'],
        exemptFromNormalization: true,
    }
  };

  const BooleanBlock = {
    blockType: Scratch.BlockType.BOOLEAN,
    disableMonitor: true,
  };

  const ReporterBlock = {
    blockType: Scratch.BlockType.REPORTER,
    disableMonitor: true,
  };

  const CommandBlock = {
    blockType: Scratch.BlockType.COMMAND,
  };

  const MessageArgument = {
    // if you are copying this for your own project, make sure to also look at the "message" menu
    type: Scratch.ArgumentType.STRING,
    menu: 'message',
    exemptFromNormalization: true,
  };

  const EmptyArgument = {
    exemptFromNormalization: true,
  };

  const ThreadStatus = {
    [RawThreadType.STATUS_RUNNING]: 'Running',
    [RawThreadType.STATUS_PROMISE_WAIT]: 'Waiting for promise',
    [RawThreadType.STATUS_YIELD]: 'Yielded',
    [RawThreadType.STATUS_YIELD_TICK]: 'Waiting for frame',
    [RawThreadType.STATUS_DONE]: 'Completed',
    [RawThreadType.STATUS_PAUSED]: 'Paused',
  };

  const ThreadStatusInternalNames = {
    [RawThreadType.STATUS_RUNNING]: 'STATUS_RUNNING',
    [RawThreadType.STATUS_PROMISE_WAIT]: 'STATUS_PROMISE_WAIT',
    [RawThreadType.STATUS_YIELD]: 'STATUS_YIELD',
    [RawThreadType.STATUS_YIELD_TICK]: 'STATUS_YIELD_TICK',
    [RawThreadType.STATUS_DONE]: 'STATUS_DONE',
    [RawThreadType.STATUS_PAUSED]: 'STATUS_PAUSED',
  };

  const RuntimePhase = {
    NOT_STEPPING: 0, // between RUNTIME_STEP_END and RUNTIME_STEP_START events (between frames)
    FRAME_START: 1, // between RUNTIME_STEP_START and BEFORE_EXECUTE events (*before* before execution phase)
    BEFORE_EXECUTE: 2, // between BEFORE_EXCUTE event and start of first thread step (before execution phase)
    EXECUTION: 3, // between start of first thread step and AFTER_EXECUTE event
    FRAME_END: 4, // between AFTER_EXECUTE and RUNTIME_STEP_END (after execution phase)
  };

  const RuntimePhaseText = {
    [RuntimePhase.NOT_STEPPING]: 'Not stepping',
    [RuntimePhase.FRAME_START]: 'Frame start',
    [RuntimePhase.BEFORE_EXECUTE]: 'Before execution',
    [RuntimePhase.EXECUTION]: 'Execution',
    [RuntimePhase.FRAME_END]: 'Frame end',
  };

  const RuntimePhaseInternalName = {
    [RuntimePhase.NOT_STEPPING]: 'NOT_STEPPING',
    [RuntimePhase.FRAME_START]: 'FRAME_START',
    [RuntimePhase.BEFORE_EXECUTE]: 'BEFORE_EXECUTE',
    [RuntimePhase.EXECUTION]: 'EXECUTION',
    [RuntimePhase.FRAME_END]: 'FRAME_END',
  };

  class SoupThreadsUtil {

    static ThreadType = ThreadType;
    static ThreadStatus = ThreadStatus;
    static RuntimePhase = RuntimePhase;

    static uid = uid;
    static originalPauseThread = RawThreadType.prototype.pause;
    static originalUnpauseThread = RawThreadType.prototype.play;
    static nullThreadWrapperPointer = nullThreadWrapperPointer;

    /**
     * Should be called as a raw thread to pause it in the name of the extension.
     */
    static pauseThreadAsSoupThreads() {
      this.soupThreadsPaused = true;
      if (this.nonSoupThreadsPaused) {
        return;
      }
      SoupThreadsUtil.originalPauseThread.call(this);
    }

    /**
     * Should be called as a raw thread to unpause it in the name of the extension.
     */
    static unpauseThreadAsSoupThreads() {
      this.soupThreadsPaused = false;
      if (this.nonSoupThreadsPaused) {
        return;
      }
      SoupThreadsUtil.originalUnpauseThread.call(this);
    }

    /**
     * Will override RawThreadType.prototype.pause.
     */
    static pauseThreadOverride() {
      this.nonSoupThreadsPaused = true;
      if (this.soupThreadsPaused) {
        return;
      }
      SoupThreadsUtil.originalPauseThread.call(this);
    }

    /**
     * Will override RawThreadType.prototype.play.
     */
    static unpauseThreadOverride() {
      this.nonSoupThreadsPaused = false;
      if (this.soupThreadsPaused) {
        return;
      }
      SoupThreadsUtil.originalUnpauseThread.call(this);
    }

    /**
     * Gets the index of the current thread in the threads array.
     * 
     * @static
     * @param {RawThreadType} threadGlobal - The "thread" global in the compiled context.
     * @returns {number} - A 0-based index within the threads array, or -1 if the current thread index doesn't exist.
     */
    static getCurrentThreadIndex(threadGlobal) {
      // Use "thread" global instead of active thread if not currently in the execution phase;
      // this catches the predicate step edge case.
      return runtime.soupThreadsRuntimePhase === RuntimePhase.EXECUTION ? runtime.sequencer.activeThreadIndex : runtime.threads.indexOf(threadGlobal);
    }

    /**
     * Converts an arbitrary block input value from an "index" menu to a 0-based index for the threads array.
     * 
     * @static
     * @param {*} INDEX - An arbitrary block input value from an "index" menu.
     * @param {RawThreadType} threadGlobal - The "thread" global in the compiled context.
     * @param {boolean} insertMode - If true, the "end" index will select the index after the last index.
     *     This is to allow inserting to the end of the array.
     * @param {boolean} absoluteMode - If true, relative indexes such as "active index" and "previous index"
     *     will be ignored and instead treated as a generic invalid string.
     * @returns {number} - A 0-based index to be used on the threads array.
     */
    static handleIndexInput(INDEX, threadGlobal, insertMode = false, absoluteMode = false, constrain = false) {
      // Convert index to a 1-based integer (or null for "end")
      switch (Scratch.Cast.toString(INDEX)) {
        case 'start':
        case 'before start':
          INDEX = 1;
          break;

        case 'end':
        case 'after end':
          INDEX = null;
          break;

        case 'previous index':
        case 'before previous':
          if (!absoluteMode) {
            let activeIndex = SoupThreadsUtil.getCurrentThreadIndex(threadGlobal);
            if (activeIndex !== -1) {
              INDEX = activeIndex;
              break;
            }
          }

        case 'active index':
        case 'before active':
          if (!absoluteMode) {
            let activeIndex = SoupThreadsUtil.getCurrentThreadIndex(threadGlobal);
            if (activeIndex !== -1) {
              INDEX = activeIndex + 1;
              break;
            }
          }

        case 'next index':
        case 'after active':
          if (!absoluteMode) {
            let activeIndex = SoupThreadsUtil.getCurrentThreadIndex(threadGlobal);
            if (activeIndex !== -1) {
              INDEX = activeIndex + 2;
              break;
            }
          }

        default:
          INDEX = Scratch.Cast.toNumber(INDEX);
          INDEX = Math.floor(INDEX);
          if (INDEX === 0) {
            INDEX = null;
          }
      }

      // Index null means "end", otherwise index is 1-based
      let end = runtime.threads.length - 1 + insertMode;
      let unconstrained = INDEX === null ? end : INDEX - 1;
      return constrain ? Math.max(0, Math.min(unconstrained, end)) : unconstrained;
    }

    /**
     * Converts an arbitrary block input value from a "target" menu to an ID of an existing target or `null`.
     * 
     * @static
     * @param {*} TARGET - An arbitrary block input value from a "target" menu.
     * @param {Object} thisTarget - The current raw target being operated on.
     * @returns {?string} - ID of an existing target or `null` if input is invalid.
     */
    static handleTargetInput(TARGET, thisTarget) {
      if (Scratch.Cast.toString(TARGET) === 'this target') {
        return thisTarget.id;
      }

      if (!(TARGET instanceof jwTargets.Type)) {
        TARGET = jwTargets.Type.toTarget(TARGET);
      }

      if (vm.runtime.targets.some((rawTarget) => (rawTarget.id === TARGET.targetId))) {
        return TARGET.targetId;
      }
      return null;
    }

    /**
     * Checks if the block contains a branch in functions of a custom block shape definition.
     * 
     * @static
     * @param {Object} ScratchBlocks - The ScratchBlocks object.
     * @param {Object} block - The block passed to the function of the custom block shape.
     * @returns {boolean} Whether the block contains a branch.
     */
    static blockContainsBranch(ScratchBlocks, block) {
      return block.inputList.some(i => i.type == ScratchBlocks.NEXT_STATEMENT);
    }

    /**
     * Generates the `leftPath` and `rightPath` functions for a custom block shape definition.
     * 
     * @static
     * @param {string} path - An SVG path of the full block shape will all commands relative.
     *     There should be a "l 0 0" command immediately before the first command and after the last command of
     *     both sides.
     *     The "h 0" and "v 0" commands can be used to begin and end an unscaled section respectively.
     *     All commands in an unscaled section (between "h 0" and "v 0") will not have their coordinates scaled as
     *     the block changes size.
     *     Finally, the "c <coefficient> <offset> <scaledOffset> 0 0 0" command pattern indicates that the magnitude
     *     of the next "v" command's parameter should be overwritten by the height of the block multiplied by
     *     `coefficient`, then plus `offset`, then plus `scaledOffset` (scaled by the same factor as scaled sections).
     *     This is intended to be used for the line separating the top and bottom of the block so that it stretches
     *     vertically.
     *     Note: if both the `offset` and `scaledOffset` paremeters of the special "c" command pattern are nonzero
     *     at once, the command will not be fully invisible in the SVG path editor, and will instead create a bulge.
     * @returns {Object} An object containing the `leftPath` and `rightPath` keys; to be merged with the custom
     *     shape definition.
     */
    static generateCustomShapeEdges(path) {
      const RelativePathOpcodes = [
        'm', 'l', 'h', 'v', 'c', 's', 'q', 't', 'a', 'z',
      ];
      const AbsolutePathOpcodes = [
        'M', 'L', 'H', 'V', 'C', 'S', 'Q', 'T', 'A', 'Z',
      ]

      // Split path into commands
      const allWords = path.split(' ');
      let allCommands = [];
      let commandIdx = -1;
      for (let word of allWords) {
        if (AbsolutePathOpcodes.includes(word)) {
          throw new Error('Cannot generate custom shape edges from a path with an absolute command');
        } else if (RelativePathOpcodes.includes(word)) {
          allCommands.push([word]);
          commandIdx += 1;
        } else {
          allCommands[commandIdx].push(word);
        }
      }

      // Split into parts with "l 0 0" command
      // Also remove all "z" commands
      let commandsByPart = [[]];
      let partIdx = 0;
      for (let command of allCommands) {
        if (command[0] === 'l' && command[1] === '0' && command[2] === '0') {
          commandsByPart.push([]);
          partIdx += 1;
        } else if (command[0] !== 'z') {
          commandsByPart[partIdx].push(command);
        }
      }

      // Split into edges (every other part)
      let commandsByEdge = [];
      for (let i = 1; i < commandsByPart.length; i += 2) {
        commandsByEdge.push(commandsByPart[i]);
      }

      // Generate functions for each edge
      let functionsByEdge = [];
      for (let i = 0; i < commandsByEdge.length; i++) {
        const edgeCommands = commandsByEdge[i];
        const isRightEdge = i === 0;

        functionsByEdge.push(function(block) {
          const edgeWidth = isRightEdge ? block.edgeShapeWidth_ : block.height / 2;
          const scalingFactor = edgeWidth / 16;
          const height = edgeWidth * 2;

          // Generate result commands
          let resultCommands = [];
          let unscaledSection = false;
          let separatorLine = false;
          let separatorLineCoefficient = null;
          let separatorLineOffset = null;
          let separatorLineScaledOffset = null;
          for (const command of edgeCommands) {
            let specialCommand = true;

            // Handle special commands
            if (command[0] === 'h' && command[1] === '0') {
              // "h 0" command; begin unscaled section
              unscaledSection = true;
            } else if (command[0] === 'v' && command[1] === '0') {
              // "v 0" command; end unscaled section
              unscaledSection = false;
            } else if (command[0] === 'c' && command[4] === '0' && command[5] === '0' && command[6] === '0') {
              // "c <coefficient> <offset> <scaledOffset> 0 0 0" command pattern (separator line)
              separatorLineCoefficient = Number.parseFloat(command[1]);
              separatorLineOffset = Number.parseFloat(command[2]);
              separatorLineScaledOffset = Number.parseFloat(command[3]);
              separatorLine = true;
            } else {
              specialCommand = false;
            }

            // Handle normal commands
            if (!specialCommand) {
              if (command[0] === 'v' && separatorLine) {
                // Handle separator line
                let sign = Math.sign(Number.parseFloat(command[1]));
                resultCommands.push(['v', (sign * (separatorLineCoefficient * height + separatorLineOffset + separatorLineScaledOffset * scalingFactor)).toString()]);
                separatorLine = false;
              } else if (unscaledSection) {
                resultCommands.push(command);
              } else if (command[0] === 'a') {
                // Arc command; only arguments 0, 1, 5, 6 should be scaled
                let scaledCommand = [command[0]];
                for (let i of [0, 1, 5, 6]) {
                  scaledCommand.push((Number.parseFloat(command[i]) * scalingFactor).toString());
                }
                resultCommands.push(scaledCommand);
              } else {
                // All arguments should be scaled
                let scaledCommand = [command[0]];
                for (let i = 1; i < command.length; i++) {
                  scaledCommand.push((Number.parseFloat(command[i]) * scalingFactor).toString());
                }
                resultCommands.push(scaledCommand);
              }
            }
          }

          // Combine result commands into a string
          let resultCommandStrings = resultCommands.map((command) => (command.join(' ')));
          let resultCommandsAsString = resultCommandStrings.join(' ');
          return [resultCommandsAsString];
        });
      }

      return {
        leftPath: functionsByEdge[1],
        rightPath: functionsByEdge[0],
      };
    }

  }

  class SoupThreadsExtension {

    constructor() {
      // Store reference to SoupThreadsUtil
      vm.SoupThreadsUtil = SoupThreadsUtil;

      // Patch thread pause and resume functions
      RawThreadType.prototype.pause = SoupThreadsUtil.pauseThreadOverride;
      RawThreadType.prototype.play = SoupThreadsUtil.unpauseThreadOverride;

      // Register compiled blocks
      runtime.registerCompiledExtensionBlocks('soupThreads', SoupThreadsExtension.compileInfo);

      // Register custom shapes
      Scratch.gui.getBlockly().then(function(ScratchBlocks) {
        let shapeInfo = SoupThreadsExtension.getShapeInfo(ScratchBlocks);
        for (let shapeId in shapeInfo) {
          ScratchBlocks.BlockSvg.registerCustomShape(`soupThreads-${shapeId}`, shapeInfo[shapeId]);
        }
      });

      // Register thread type
      vm.SoupThreads = Thread;
      runtime.registerSerializer(
          'soupThread',
          Thread.Type.serialize,
          Thread.Type.unserialize,
      );

      // Load dependencies
      if (!vm.jwArray) { vm.extensionManager.loadExtensionIdSync('jwArray'); }
      if (!vm.jwTargets) { vm.extensionManager.loadExtensionIdSync('jwTargets'); }
      jwArray = vm.jwArray;
      jwTargets = vm.jwTargets;

      // Set up state
      runtime.sequencer.soupThreadsWorkTime = null;
      runtime.soupThreadsTickFromInit = 0;
      runtime.soupThreadsFrameFromInit = 0;
      runtime.soupThreadsTickFromStart = 0;
      runtime.soupThreadsFrameFromStart = 0;
      runtime.soupThreadsTickWithinFrame = 0;
      runtime.soupThreadsExecuteStartTime = null;
      runtime.soupThreadsLastExecuteStartTime = null;
      runtime.soupThreadsLastExecuteEndTime = null;
      runtime.soupThreadsLastBroadcastRawThreads = [];
      runtime.soupThreadsRuntimePhase = RuntimePhase.NOT_STEPPING;

      // Register event listeners

      runtime.on('RUNTIME_STEP_START', function() {
        // Runs before every frame.

        runtime.soupThreadsRuntimePhase = RuntimePhase.FRAME_START;

        runtime.soupThreadsFrameFromInit += 1;
        runtime.soupThreadsFrameFromStart += 1;

        runtime.soupThreadsTickWithinFrame = 0;
      });

      runtime.on('BEFORE_EXECUTE', function() {
        // Runs before the execution phase every frame.

        runtime.soupThreadsRuntimePhase = RuntimePhase.BEFORE_EXECUTE;

        runtime.soupThreadsLastExecuteStartTime = runtime.soupThreadsExecuteStartTime;
        runtime.soupThreadsExecuteStartTime = Date.now();

        // Calculate work time
        // Mimics this line from sequencer.js: https://github.com/PenguinMod/PenguinMod-Vm/blob/b88731f3f93ed36d2b57024f8e8d758b6b60b54e/src/engine/sequencer.js#L74
        runtime.sequencer.soupThreadsWorkTime = 0.75 * runtime.currentStepTime;
      });

      runtime.on('BEFORE_THREAD_CONSIDERED', function(rawThread) {
        // Runs before every thread step.

        runtime.soupThreadsRuntimePhase = RuntimePhase.EXECUTION;
      });

      runtime.on('AFTER_EXECUTE', function() {
        // Runs after execution phase every frame but before redraw.

        runtime.soupThreadsRuntimePhase = RuntimePhase.FRAME_END;

        runtime.soupThreadsLastExecuteEndTime = Date.now();
      });

      runtime.on('RUNTIME_STEP_END', function() {
        // Runs after every frame.

        runtime.soupThreadsRuntimePhase = RuntimePhase.NOT_STEPPING;
      })

      runtime.on('BEFORE_TICK', function() {
        // Runs before every tick.

        runtime.soupThreadsTickFromInit += 1;
        runtime.soupThreadsTickFromStart += 1;
        runtime.soupThreadsTickWithinFrame += 1;
      });

      runtime.on('PROJECT_START', function() {
        // Runs when blue flag clicked, after the state has been reset.

        runtime.soupThreadsTickFromStart = 0;
        runtime.soupThreadsFrameFromStart = 0;
      });

      runtime.on('HATS_STARTED', function(requestedHatOpcode, optMatchFields, optTarget, newThreads) {
        // Runs when runtime.startHats or util.startHats is called.

        if (requestedHatOpcode === 'event_whenbroadcastreceived') {
          runtime.soupThreadsLastBroadcastRawThreads = newThreads;
        }
      });
    }

    static getShapeInfo(ScratchBlocks) {
      // https://docs.penguinmod.com/development/extensions/api/blocks/custom-block-shape/
      // https://yqnn.github.io/svg-path-editor/

      const BlockSvg = ScratchBlocks.BlockSvg;

      // const threadShapeMaxScaledHeight = 96;

      // const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 h 12 l 0 0 h 3 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -3 l 0 0 h -12 h -16 h -12 l 0 0 h -3 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 3 l 0 0 z');
      // const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 12 h 6 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -6 h -12 l 0 0 h -16 l 0 0 h -12 h -6 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 6 h 12 l 0 0 z');
      // const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 10 h 6 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -6 h -10 l 0 0 h -16 l 0 0 h -10 h -6 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 6 h 10 l 0 0 z');
      // const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 2 h 6 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -6 h -2 l 0 0 h -16 l 0 0 h -10 h -6 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 6 h 10 l 0 0 z');
      // const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 4 0 l 0 0 h 10 h 6 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -6 h -10 l 0 0 z m -8 32 l 0 0 h -10 h -6 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 6 h 10 l 0 0 z');
      const threadScaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 4 0 l 0 0 h 10 h 8 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 c 0.5 0 -10.5 0 0 0 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 c 0.5 0 -10.5 0 0 0 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -8 h -10 l 0 0 z m -8 32 l 0 0 h -10 h -8 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 c 1 0 -17 0 0 0 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 8 h 10 l 0 0 z');

      // const threadUnscaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 h 12 l 0 0 h 0 h 3 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 v 0 c 0.5 -10.5 0 0 0 0 v 5.5 h 0 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -1.9 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 v 0 c 0.5 -10.5 0 0 0 0 v 5.5 h 0 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -3 v 0 l 0 0 h -12 h -16 h -12 l 0 0 h 0 h -3 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 v 0 c 1 -17 0 0 0 0 v -15 h 0 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 3 v 0 l 0 0 z');
      // const threadUnscaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 h 12 l 0 0 h 0 h 9 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -6 v 4.5 h 3 c 1.5 0 3 1.5 3 3 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 3 0 3 -1.5 6 -1.5 c 6 0 6 3 12 3 c 3 0 3 -1.5 6 -1.5 v 12 c -3 0 -3 1.5 -6 1.5 c -6 0 -6 -3 -12 -3 c -3 0 -3 1.5 -6 1.5 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 0 1.5 -1.5 3 -3 3 h -3 v 4.5 h 6 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -9 v 0 l 0 0 h -12 h -16 h -12 l 0 0 h 0 h -9 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 6 v -4.5 h -3 c -1.5 0 -3 -1.5 -3 -3 v 0 c 1 -51 0 0 0 0 v -45 h 0 c 0 -1.5 1.5 -3 3 -3 h 3 v -4.5 h -6 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 9 v 0 l 0 0 z');
      // const threadUnscaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 h 12 l 0 0 h 0 h 16 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -6 v 4.5 h 3 c 1.5 0 3 1.5 3 3 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 3 0 3 -1.5 6 -1.5 c 6 0 6 3 12 3 c 3 0 3 -1.5 6 -1.5 v 12 c -3 0 -3 1.5 -6 1.5 c -6 0 -6 -3 -12 -3 c -3 0 -3 1.5 -6 1.5 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 0 1.5 -1.5 3 -3 3 h -3 v 4.5 h 6 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -16 v 0 l 0 0 h -12 h -16 h -12 l 0 0 h 0 h -16 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 6 v -4.5 h -3 c -1.5 0 -3 -1.5 -3 -3 v 0 c 1 -51 0 0 0 0 v -45 h 0 c 0 -1.5 1.5 -3 3 -3 h 3 v -4.5 h -6 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 16 v 0 l 0 0 z');
      // const threadUnscaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 4 0 l 0 0 h 0 h 16 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -6 v 4.5 h 3 c 1.5 0 3 1.5 3 3 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 3 0 3 -1.5 6 -1.5 c 6 0 6 3 12 3 c 3 0 3 -1.5 6 -1.5 v 12 c -3 0 -3 1.5 -6 1.5 c -6 0 -6 -3 -12 -3 c -3 0 -3 1.5 -6 1.5 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 0 1.5 -1.5 3 -3 3 h -3 v 4.5 h 6 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -16 v 0 l 0 0 z m -8 96 l 0 0 h 0 h -16 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 6 v -4.5 h -3 c -1.5 0 -3 -1.5 -3 -3 v 0 c 1 -51 0 0 0 0 v -45 h 0 c 0 -1.5 1.5 -3 3 -3 h 3 v -4.5 h -6 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 16 v 0 l 0 0 z');
      const threadUnscaledShapeEdges = SoupThreadsUtil.generateCustomShapeEdges('m 4 0 l 0 0 h 0 h 8 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -6 v 4.5 h 3 c 1.5 0 3 1.5 3 3 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 3 0 3 -1.5 6 -1.5 c 6 0 6 3 12 3 c 3 0 3 -1.5 6 -1.5 v 12 c -3 0 -3 1.5 -6 1.5 c -6 0 -6 -3 -12 -3 c -3 0 -3 1.5 -6 1.5 v 0 c 0.5 -31.5 0 0 0 0 v 16.5 h 0 c 0 1.5 -1.5 3 -3 3 h -3 v 4.5 h 6 c 1.5 0 3 1.5 3 3 v 12 c 0 1.5 -1.5 3 -3 3 h -8 v 0 l 0 0 z m -8 96 l 0 0 h 0 h -8 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 6 v -4.5 h -3 c -1.5 0 -3 -1.5 -3 -3 v 0 c 1 -51 0 0 0 0 v -45 h 0 c 0 -1.5 1.5 -3 3 -3 h 3 v -4.5 h -6 c -1.5 0 -3 -1.5 -3 -3 v -12 c 0 -1.5 1.5 -3 3 -3 h 8 v 0 l 0 0 z');

      // const threadArgumentShapePath = 'm 16 0 h 12 h 3 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -2 v 1.5 h 1 c 0.5 0 1 0.5 1 1 v 5.5 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -2 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 v 5.5 c 0 0.5 -0.5 1 -1 1 h -1 v 1.5 h 2 c 0.5 0 1 0.5 1 1 v 4 c 0 0.5 -0.5 1 -1 1 h -3 h -12 h -12 h -3 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 2 v -1.5 h -1 c -0.5 0 -1 -0.5 -1 -1 v -15 c 0 -0.5 0.5 -1 1 -1 h 1 v -1.5 h -2 c -0.5 0 -1 -0.5 -1 -1 v -4 c 0 -0.5 0.5 -1 1 -1 h 3 z';
      const threadArgumentShapePath = 'm 16 0 h 12 h 2.5 c 0.75 0 1.5 0.75 1.5 1.5 v 4 c 0 0.75 -0.75 1.5 -1.5 1.5 h -3 v 2.25 h 1.5 c 0.75 0 1.5 0.75 1.5 1.5 v 3.25 c 1 0 1 -0.5 2 -0.5 c 2 0 2 1 4 1 c 1 0 1 -0.5 2 -0.5 v 4 c -1 0 -1 0.5 -2 0.5 c -2 0 -2 -1 -4 -1 c -1 0 -1 0.5 -2 0.5 v 3.25 c 0 0.75 -0.75 1.5 -1.5 1.5 h -1.5 v 2.25 h 3 c 0.75 0 1.5 0.75 1.5 1.5 v 4 c 0 0.75 -0.75 1.5 -1.5 1.5 h -2.5 h -12 h -12 h -2.5 c -0.75 0 -1.5 -0.75 -1.5 -1.5 v -4 c 0 -0.75 0.75 -1.5 1.5 -1.5 h 3 v -2.25 h -1.5 c -0.75 0 -1.5 -0.75 -1.5 -1.5 v -10.5 c 0 -0.75 0.75 -1.5 1.5 -1.5 h 1.5 v -2.25 h -3 c -0.75 0 -1.5 -0.75 -1.5 -1.5 v -4 c 0 -0.75 0.75 -1.5 1.5 -1.5 h 2.5 z';

      return {

        thread: {
          emptyInputPath: threadArgumentShapePath,
          emptyInputWidth: 9 * BlockSvg.GRID_UNIT,

          leftPath(block) {
            const edgeWidth = block.height / 2;
            const height = edgeWidth * 2;

            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            if (/* height > threadShapeMaxScaledHeight && */ hasASubstack) {
              return threadUnscaledShapeEdges.leftPath(block);
            }
            return threadScaledShapeEdges.leftPath(block);
          },

          rightPath(block) {
            const edgeWidth = block.edgeShapeWidth_;
            const height = edgeWidth * 2;

            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            if (/* height > threadShapeMaxScaledHeight && */ hasASubstack) {
              return threadUnscaledShapeEdges.rightPath(block);
            }
            return threadScaledShapeEdges.rightPath(block);
          },

          blockPadding: {
            internal: {
              // 0: 3 * BlockSvg.GRID_UNIT, // 0 means field
            },
            external: {},
          },

          blockPaddingStart(block, otherShape, firstInput, firstField, row) {
            return -2 * BlockSvg.GRID_UNIT;
          },

          blockPaddingEnd(block, otherShape, firstInput, firstField, row) {
            return -2 * BlockSvg.GRID_UNIT;
          },

          outputLeftPadding(block) {
            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            const edgeWidth = block.height / 2;
            const height = edgeWidth * 2;

            let padding = 0;

            // Patches bug where reporter blocks with branches will move to the right as they get taller.
            // Copied from here: https://github.com/Dicuo/Iterators-Extension/blob/849b32e5b1566e2710cfbdffa00d24c1a1e4e94a/Iterators%20Extension.js#L503-L506
            // div got it from jwklong. no clue why this works but let's just roll with it
            if (hasASubstack) {
              padding += -edgeWidth + (5.5 * BlockSvg.GRID_UNIT);
            }

            if (hasASubstack) {
              padding += -3 * BlockSvg.GRID_UNIT;
            }

            if (!hasASubstack) {
              // Width of overhang from nubs over edge of thread body
              padding += 3 * (edgeWidth / 16);
            }

            return padding;
          },

          outputRightPadding(block) {
            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            const edgeWidth = block.edgeShapeWidth_;
            const height = edgeWidth * 2;
            let padding = 0;

            if (!hasASubstack) {
              // Width of overhang from nubs and thread over edge of thread body
              padding += 10 * (edgeWidth / 16);
            }

            return padding;
          },
        },

        wave: {
          emptyInputPath: 'm 16 0 h 16 l 0 0 h 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 l 0 0 h -16 l 0 0 h 0 c -4 1 -4 2 -8 2 c -8 0 -8 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 c 1 0 0 0 0 0 v -32 h 0 c 4 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 l 0 0 z',
          emptyInputWidth: 20 * BlockSvg.GRID_UNIT,

          // See docstring of `generateCustomShapeEdges` for info.
          ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 l 0 0 h -16 l 0 0 h 0 c -4 1 -4 2 -8 2 c -8 0 -8 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 c 1 0 0 0 0 0 v -32 h 0 c 4 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 l 0 0 z'),

          // Negative values allow for shape edges to overlap with start and end of block text in reporters
          blockPaddingStart(block, otherShape, firstInput, firstField, row) {
            return -5 * BlockSvg.GRID_UNIT;
          },
          blockPaddingEnd(block, otherShape, lastInput, lastField, row) {
            return -5 * BlockSvg.GRID_UNIT;
          },

          outputLeftPadding(block) {
            let padding = 0;

            // Patches bug where reporter blocks with branches will move to the right as they get taller.
            // Copied from here: https://github.com/Dicuo/Iterators-Extension/blob/849b32e5b1566e2710cfbdffa00d24c1a1e4e94a/Iterators%20Extension.js#L503-L506
            // div got it from jwklong. no clue why this works but lets just roll with it
            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            if (hasASubstack) {
              padding += -block.height/2 + (5.5 * BlockSvg.GRID_UNIT);
            }

            // Prevents reporters from going off the left edge of the palette.
            padding += (hasASubstack) ? (2.5 * BlockSvg.GRID_UNIT) : (4.5 * BlockSvg.GRID_UNIT);

            return padding;
          },
        },

        flag: {
          // emptyInputPath: 'm 16 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 c 1 0 0 0 0 0 v 32 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 l 0 4 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 l 0 -4 v -32 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 z',
          // emptyInputPath: 'm 4 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 c 1 0 0 0 0 0 v 28 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 l 0 4 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v -32 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 z',
          emptyInputPath: 'm 4 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 c 1 0 0 0 0 0 v 26 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 l 0 6 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v -32 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 z',
          emptyInputWidth: 9 * BlockSvg.GRID_UNIT,

          // See docstring of `generateCustomShapeEdges` for info.
          // ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 l 0 0 h -16 l 0 0 h 0 c -2 0 -2 -2 -4 -2 l 0 6 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 l 0 -4 v 0 c 1 0 0 0 0 0 v -32 h 0 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 l 0 2 c 2 0 2 -2 4 -2 v 0 l 0 0 z'),
          // ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 l 0 0 h -16 l 0 0 h 0 c -6 0 -6 -8 -12 -8 l 0 8 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v 0 c 1 0 0 0 0 0 v -32 h 0 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 l 0 4 c 6 0 6 -4 12 -4 v 0 l 0 0 z'),
          // ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 3 -1 4 -2 8 -2 c 8 0 8 4 16 4 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -9 0 -9 -4 -16 -4 c -4 0 -4 1 -8 2 v 0 l 0 0 h -16 l 0 0 h 0 l 0 2 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v 0 v -2 c 1 0 0 0 0 0 v -32 h 0 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 v 0 l 0 0 z'),
          // ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 4 1 4 2 8 2 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -4 0 -4 -1 -8 -2 v 0 l 0 0 h -16 l 0 0 h 0 c -4 -1 -4 -2 -8 -2 c -4 0 -4 1 -8 2 l 0 2 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v -2 v 0 c 1 0 0 0 0 0 v -32 h 0 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 c 4 -1 4 -2 8 -2 c 4 0 4 1 8 2 v 0 l 0 0 z'),
          ...SoupThreadsUtil.generateCustomShapeEdges('m 16 0 h 16 l 0 0 h 0 c 4 1 4 2 8 2 c 4 0 4 -1 8 -2 v 0 c 1 0 0 0 0 0 v 32 h 0 c -4 1 -4 2 -8 2 c -4 0 -4 -1 -8 -2 v 0 l 0 0 h -16 l 0 0 h 0 c -4 -1 -4 -2 -8 -2 c -4 0 -4 1 -8 2 c 0 1 -1 2 -2 2 c -1 0 -2 -1 -2 -2 v 0 c 1 0 0 0 0 0 v -32 h 0 c 0 -1 1 -2 2 -2 c 1 0 2 1 2 2 c 4 -1 4 -2 8 -2 c 4 0 4 1 8 2 v 0 l 0 0 z'),

          // Negative values allow for shape edges to overlap with start and end of block text in reporters
          blockPaddingStart(block, otherShape, firstInput, firstField, row) {
            return -2.5 * BlockSvg.GRID_UNIT;
          },
          blockPaddingEnd(block, otherShape, lastInput, lastField, row) {
            return -2.5 * BlockSvg.GRID_UNIT;
          },

          outputLeftPadding(block) {
            let padding = 0;

            // Patches bug where reporter blocks with branches will move to the right as they get taller.
            // Copied from here: https://github.com/Dicuo/Iterators-Extension/blob/849b32e5b1566e2710cfbdffa00d24c1a1e4e94a/Iterators%20Extension.js#L503-L506
            // div got it from jwklong. no clue why this works but lets just roll with it
            const hasASubstack = SoupThreadsUtil.blockContainsBranch(ScratchBlocks, block);
            if (hasASubstack) {
              padding += -block.height/2 + (5.5 * BlockSvg.GRID_UNIT);
            }

            // Aligns reporters to the left edge of the palette.
            padding += (hasASubstack) ? (-0.5 * BlockSvg.GRID_UNIT) : (1.5 * BlockSvg.GRID_UNIT);

            return padding;
          },
        },

      };
    }

    getInfo() {
      return {
        id: 'soupThreads',
        name: 'Threads',
        docsURI: 'https://github.com/the-can-of-soup/pm_threads/blob/main/docs/Documentation.md',
        color1: '#45c010',
        blocks: [
          {
            opcode: 'currentThread',
            text: 'active thread',
            ...Thread.Block,
          },
          {
            opcode: 'currentThreadIdx',
            text: 'active index',
            ...ReporterBlock,
          },
          {
            opcode: 'nullThread',
            text: 'null thread',
            ...Thread.Block,
          },
          /*
          {
            opcode: 'firstThread',
            text: '(not implemented) first thread',
            ...Thread.Block,
          },
          {
            opcode: 'lastThread',
            text: '(not implemented) last thread',
            ...Thread.Block,
          },
          */
          {
            opcode: 'threadAt',
            text: 'thread at [INDEX]',
            ...Thread.Block,
            arguments: {
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'index',
                defaultValue: 'start',
              },
            }
          },

          '---',

          {
            opcode: 'builderNoReturn',
            text: ['new thread in [TARGET] inserted [INDEX]', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...CommandBlock,
            branches: [{}],
            arguments: {
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
              TARGET: {
                shape: jwTargets.Argument.shape, // Do not include "check" parameter from jwTargets.Argument because that breaks menu
                exemptFromNormalization: true,
                // fillIn: 'menu_target',
                menu: 'target',
              },
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: AsyncIcon,
              },
            }
          },
          {
            opcode: 'builder',
            text: ['new thread in [TARGET] inserted [INDEX]', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...Thread.Block,
            branches: [{}],
            arguments: {
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
              TARGET: {
                shape: jwTargets.Argument.shape, // Do not include "check" parameter from jwTargets.Argument because that breaks menu
                exemptFromNormalization: true,
                // fillIn: 'menu_target',
                menu: 'target',
              },
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: AsyncIcon,
              },
            }
          },
          /*
          {
            opcode: 'builderSecondSubstackLolwut',
            text: ['(renderer testing) builder with a', 'second substack lolwut??', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              null, // text 2
              null, // branch 2
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...Thread.Block,
            branches: [{}, {}],
            arguments: {
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: AsyncIcon,
              },
            }
          },
          */

          '---',

          {
            opcode: 'getTarget',
            text: 'target of [THREAD]',
            ...jwTargets.Block,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'getId',
            text: 'id of [THREAD]',
            ...ReporterBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'getIndex',
            text: 'index of [THREAD]',
            ...ReporterBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'getStatus',
            text: 'status [STATUSFORMAT] of [THREAD]',
            ...ReporterBlock,
            arguments: {
              THREAD: Thread.Argument,
              STATUSFORMAT: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                menu: 'statusFormat',
                defaultValue: '#',
              },
            }
          },
          {
            opcode: 'getOriginalStatus',
            text: 'unpaused status [STATUSFORMAT] of [THREAD]',
            ...ReporterBlock,
            arguments: {
              THREAD: Thread.Argument,
              STATUSFORMAT: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                menu: 'statusFormat',
                defaultValue: '#',
              },
            }
          },
          {
            opcode: 'getHeader',
            text: 'info text of [THREAD]',
            ...ReporterBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },

          '---',

          {
            opcode: 'getThreadVar',
            text: 'get [VARIABLE] in [THREAD]',
            ...ReporterBlock,
            allowDropAnywhere: true,
            arguments: {
              VARIABLE: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                defaultValue: 'foo',
              },
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'setThreadVar',
            text: 'set [VARIABLE] in [THREAD] to [VALUE]',
            ...CommandBlock,
            arguments: {
              VARIABLE: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                defaultValue: 'foo',
              },
              VALUE: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                defaultValue: 'bar',
              },
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'getThreadVarNames',
            text: 'variables in [THREAD]',
            ...jwArray.Block,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'deleteThreadVar',
            text: 'delete [VARIABLE] in [THREAD]',
            ...CommandBlock,
            arguments: {
              VARIABLE: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                defaultValue: 'foo',
              },
              THREAD: Thread.Argument,
            }
          },

          '---',

          {
            opcode: 'isThread',
            text: '[VALUE] is a thread?',
            ...BooleanBlock,
            arguments: {
              VALUE: EmptyArgument,
            }
          },
          {
            opcode: 'threadsEqual',
            text: '[THREADONE] is [THREADTWO]',
            ...BooleanBlock,
            arguments: {
              THREADONE: Thread.Argument,
              THREADTWO: Thread.Argument,
            }
          },
          {
            opcode: 'isNull',
            text: '[THREAD] is null?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isRunning',
            text: '[THREAD] is alive?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isFinished',
            text: '[THREAD] exited naturally?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isKilled',
            text: '[THREAD] was killed?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isPaused',
            text: '[THREAD] was paused manually?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isLimbo',
            text: '[THREAD] is in limbo?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isOrphaned',
            text: '[THREAD] is orphaned?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isMonitor',
            text: '[THREAD] is a monitor updater?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isExecutableHat',
            text: '[THREAD] is an executable hat thread?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'isStackClick',
            text: '[THREAD] was started by clicking in the editor?',
            ...BooleanBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },

          '---',

          {
            opcode: 'killThread',
            text: 'kill [THREAD]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'pauseThread',
            text: 'pause [THREAD]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          {
            opcode: 'unpauseThread',
            text: 'unpause [THREAD]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },

          '---',

          {
            opcode: 'yield',
            text: 'yield',
            ...CommandBlock,
          },
          {
            opcode: 'multiYield',
            text: 'yield [TIMES] times',
            ...CommandBlock,
            arguments: {
              TIMES: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                defaultValue: 30,
              },
            }
          },
          {
            opcode: 'yieldBack',
            text: 'yield to previous thread',
            ...CommandBlock,
          },
          /*
          {
            opcode: 'yieldTo',
            text: '(not implemented) yield to [THREAD]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
            }
          },
          */
          {
            opcode: 'yieldToThread',
            text: 'yield to [ACTIVETHREAD]',
            ...CommandBlock,
            arguments: {
              ACTIVETHREAD: Thread.Argument,
            }
          },
          {
            opcode: 'yieldToIndex',
            text: 'yield to thread at [ACTIVEINDEX]',
            ...CommandBlock,
            arguments: {
              ACTIVEINDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'index',
                defaultValue: 'start',
              },
            }
          },
          {
            opcode: 'yieldToEnd',
            text: 'yield to end of tick',
            ...CommandBlock,
          },

          '---',

          {
            opcode: 'broadcastAt',
            text: 'broadcast [MESSAGE] to [INDEX]',
            ...CommandBlock,
            arguments: {
              MESSAGE: MessageArgument,
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
            }
          },
          {
            opcode: 'broadcastAtAndWait',
            text: 'broadcast [MESSAGE] to [INDEX] and wait',
            ...CommandBlock,
            arguments: {
              MESSAGE: MessageArgument,
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
            }
          },
          {
            opcode: 'broadcastAtomic',
            text: 'step [MESSAGE] immediately and return',
            ...CommandBlock,
            arguments: {
              MESSAGE: MessageArgument,
            }
          },
          {
            opcode: 'getLastBroadcastThreads',
            text: 'last broadcast threads',
            ...jwArray.Block,
          },
          {
            opcode: 'getLastBroadcastFirstThread',
            text: 'first thread from last broadcast',
            ...Thread.Block,
          },

          '---',

          {
            opcode: 'getThreads',
            ...jwArray.Block,
            disableMonitor: false,
            text: 'threads',
          },
          {
            opcode: 'getThreadsInTarget',
            ...jwArray.Block,
            text: 'threads in [TARGET]',
            arguments: {
              TARGET: {
                shape: jwTargets.Argument.shape, // Do not include "check" parameter from jwTargets.Argument because that breaks menu
                exemptFromNormalization: true,
                // fillIn: 'menu_target',
                menu: 'target',
              },
            }
          },
          {
            opcode: 'setRunningThreadsActiveThread',
            text: 'set threads to [THREADS] and yield to [ACTIVETHREAD]',
            ...CommandBlock,
            arguments: {
              THREADS: jwArray.Argument,
              ACTIVETHREAD: Thread.Argument,
            }
          },
          {
            opcode: 'setRunningThreadsActiveIndex',
            text: 'set threads to [THREADS] and yield to thread at [ACTIVEINDEX]',
            ...CommandBlock,
            arguments: {
              THREADS: jwArray.Argument,
              ACTIVEINDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexAbsolute',
                defaultValue: 'start',
              },
            }
          },
          /*
          {
            opcode: 'moveThreadRelative',
            text: '(not implemented) move [THREADONE] to [BEFOREORAFTER] [THREADTWO]',
            ...CommandBlock,
            arguments: {
              THREADONE: Thread.Argument,
              BEFOREORAFTER: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                menu: 'beforeOrAfter',
                defaultValue: 'before',
              },
              THREADTWO: Thread.Argument,
            }
          },
          */
          {
            opcode: 'moveThread',
            text: 'move [THREAD] to [INDEX]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
              INDEX: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
            }
          },
          /*
          {
            opcode: 'moveThreadByIndex',
            text: '(not implemented) move thread at [INDEXONE] to [INDEXTWO]',
            ...CommandBlock,
            arguments: {
              THREAD: Thread.Argument,
              INDEXONE: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'index',
                defaultValue: 'end',
              },
              INDEXTWO: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'indexInsert',
                defaultValue: 'after end',
              },
            }
          },
          */
          {
            opcode: 'swapThreads',
            text: 'swap [THREADONE] with [THREADTWO]',
            ...CommandBlock,
            arguments: {
              THREADONE: Thread.Argument,
              THREADTWO: Thread.Argument,
            }
          },
          /*
          {
            opcode: 'swapThreadsByIndex',
            text: '(not implemented) swap thread at [INDEXONE] with thread at [INDEXTWO]',
            ...CommandBlock,
            arguments: {
              INDEXONE: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'index',
                defaultValue: 'end',
              },
              INDEXTWO: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                menu: 'index',
                defaultValue: 'end',
              },
            }
          },
          */

          '---',

          {
            opcode: 'repeatAtomic',
            text: ['repeat [TIMES] without yielding', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...CommandBlock,
            branches: [{}],
            arguments: {
              TIMES: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                defaultValue: 10,
              },
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: LoopIcon,
              },
            }
          },
          {
            opcode: 'repeatUntilAtomic',
            text: ['repeat until [CONDITION] without yielding', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...CommandBlock,
            branches: [{}],
            arguments: {
              CONDITION: {
                type: Scratch.ArgumentType.BOOLEAN,
                exemptFromNormalization: true,
              },
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: LoopIcon,
              },
            }
          },
          {
            opcode: 'repeatWhileAtomic',
            text: ['while [CONDITION] without yielding', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...CommandBlock,
            branches: [{}],
            arguments: {
              CONDITION: {
                type: Scratch.ArgumentType.BOOLEAN,
                exemptFromNormalization: true,
              },
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: LoopIcon,
              },
            }
          },
          {
            opcode: 'repeatForeverAtomic',
            text: ['forever without yielding', '[ICON]'],
            alignments: [
              null, // text
              null, // branch
              Scratch.ArgumentAlignment.RIGHT, // icon
            ],
            ...CommandBlock,
            branches: [{}],
            isTerminal: true,
            arguments: {
              ICON: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: LoopIcon,
              },
            },
            mutations: {
              init(block) {
                block.nextStatementIsDynamic_ = true;
                block.hasBreak_ = false;
              },
              serialize(block, settings) {
                // Key names need to be all lowercase for some reason
                settings.isterminal = block.hasBreak_;
              },
              deserialize(block, settings) {
                // Partially stolen from PenguinMod Block Mutator API documentation
                block.setNextStatement(settings.isterminal !== false && settings.isterminal !== 'false', 'normal');
              },
            }
          },

          // '---',

          // {
          //   opcode: 'afterDeath',
          //   text: '(not implemented) immediately after [THREAD] dies',
          //   blockType: Scratch.BlockType.HAT,
          //   isEdgeActivated: false,
          //   shouldRestartExistingThreads: false, // While there is already a thread alive from this hat, repeated events will be ignored.
          //   arguments: {
          //     THREAD: Thread.Argument,
          //   }
          // },

          '---',

          {
            opcode: 'getTickOverall',
            text: 'tick # from init',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getFrameOverall',
            text: 'frame # from init',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getTick',
            text: 'tick # from [BLUEFLAG]',
            ...ReporterBlock,
            disableMonitor: false,
            arguments: {
              BLUEFLAG: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: BlueFlagIcon,
              },
            }
          },
          {
            opcode: 'getFrame',
            text: 'frame # from [BLUEFLAG]',
            ...ReporterBlock,
            disableMonitor: false,
            arguments: {
              BLUEFLAG: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: BlueFlagIcon,
              },
            }
          },
          {
            opcode: 'getTickInFrame',
            text: 'tick # this frame',
            ...ReporterBlock,
            arguments: {
              BLUEFLAG: {
                type: Scratch.ArgumentType.IMAGE,
                dataURI: BlueFlagIcon,
              },
            }
          },

          '---',

          {
            opcode: 'isPredicateStep',
            text: 'this is a predicate step?',
            ...BooleanBlock,
          },
          {
            opcode: 'getRuntimePhase',
            text: 'runtime phase [STATUSFORMAT]',
            ...ReporterBlock,
            arguments: {
              STATUSFORMAT: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                menu: 'statusFormat',
                defaultValue: '#',
              },
            }
          },

          '---',

          {
            opcode: 'getWarpMode',
            text: 'warp mode',
            ...BooleanBlock,
          },
          {
            opcode: 'setWarpModeFor',
            text: '[SETBOOLEAN] warp mode for',
            ...CommandBlock,
            branches: [{}],
            arguments: {
              SETBOOLEAN: {
                type: Scratch.ArgumentType.STRING,
                exemptFromNormalization: true,
                menu: 'setBoolean',
                defaultValue: 'enable',
              },
            }
          },

          '---',

          {
            opcode: 'getGraphicsUpdated',
            text: 'graphics updated',
            ...BooleanBlock,
          },
          {
            opcode: 'setGraphicsUpdated',
            text: 'set graphics updated to [VALUE]',
            ...CommandBlock,
            arguments: {
              VALUE: {
                type: Scratch.ArgumentType.BOOLEAN,
                exemptFromNormalization: true,
              },
            }
          },

          '---',

          {
            opcode: 'getFrameTime',
            text: 'target frame time',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getLastFrameMeasuredTime',
            text: 'last measured frame time',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getWorkTime',
            text: 'target work time',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getLastFrameMeasuredWorkTime',
            text: 'last measured work time',
            ...ReporterBlock,
            disableMonitor: false,
          },
          {
            opcode: 'getWorkTimer',
            text: 'work timer',
            ...ReporterBlock,
            disableMonitor: false,
          },

          { blockType: Scratch.BlockType.LABEL, text: "Threads - DANGEROUS" },

          {
            opcode: 'setWorkTimer',
            text: 'set work timer to [TIME]',
            ...CommandBlock,
            arguments: {
              TIME: {
                type: Scratch.ArgumentType.NUMBER,
                exemptFromNormalization: true,
                defaultValue: 0,
              },
            }
          },
        ],
        menus: {
          index: {
            acceptReporters: true,
            isTypeable: true,
            isNumeric: true,
            items: [
              {
                text: 'start',
                value: 'start',
              },
              {
                text: 'end',
                value: 'end',
              },
              {
                text: 'previous index',
                value: 'previous index',
              },
              {
                text: 'active index',
                value: 'active index',
              },
              {
                text: 'next index',
                value: 'next index',
              },
              {
                text: '(you can put an index here)',
                value: '1',
              },
            ],
          },
          indexAbsolute: {
            acceptReporters: true,
            isTypeable: true,
            isNumeric: true,
            items: [
              {
                text: 'start',
                value: 'start',
              },
              {
                text: 'end',
                value: 'end',
              },
              {
                text: '(you can put an index here)',
                value: '1',
              },
            ],
          },
          indexInsert: {
            acceptReporters: true,
            isTypeable: true,
            isNumeric: true,
            items: [
              {
                text: 'before start',
                value: 'before start',
              },
              {
                text: 'after end',
                value: 'after end',
              },
              {
                text: 'before previous',
                value: 'before previous',
              },
              {
                text: 'before active',
                value: 'before active',
              },
              {
                text: 'after active',
                value: 'after active',
              },
              {
                text: '(you can put an index here)',
                value: '1',
              },
            ],
          },
          indexInsertAbsolute: {
            acceptReporters: true,
            isTypeable: true,
            isNumeric: true,
            items: [
              {
                text: 'before start',
                value: 'before start',
              },
              {
                text: 'after end',
                value: 'after end',
              },
              {
                text: '(you can put an index here)',
                value: '1',
              },
            ],
          },
          target: {
            acceptReporters: true,
            items: 'getTargetMenu',
          },
          statusFormat: {
            acceptReporters: false,
            items: [
              {
                text: '#',
                value: '#',
              },
              {
                text: 'text',
                value: 'text',
              },
              {
                text: 'internal name',
                value: 'internal name',
              },
            ]
          },
          setBoolean: {
            acceptReporters: false,
            items: [
              {
                text: 'disable',
                value: 'disable',
              },
              {
                text: 'enable',
                value: 'enable',
              },
            ]
          },
          beforeOrAfter: {
            acceptReporters: false,
            items: [
              {
                text: 'before',
                value: 'before',
              },
              {
                text: 'after',
                value: 'after',
              },
            ]
          },
          message: {
            // if you are copying this for your own project, make sure to also look at MessageArgument
            acceptReporters: true,
            // bro why the heck isn't this documented anywhere
            // this took me so long to find
            variableType: vm.exports.Variable.BROADCAST_MESSAGE_TYPE,
            // props to @godslayerakp for adding this feature; before, the default message name was "i" for some reason,
            // so it would've been necessary for me to use XML or some other workaround
            defaultName: 'message1',
          },
        },
      };
    }

    getTargetMenu() {
      let menuItems = [{
        text: 'this target',
        value: 'this target',
      }];

      for (let i = 0; i < runtime.targets.length; i++) {
        let target = runtime.targets[i];
        let sprite = target.sprite;
        if (target.isOriginal) {
          menuItems.push({
            text: sprite.name,
            value: target.id,
          });
        }
      }

      // menuItems.push({
      //   text: '(you can put a target here)',
      //   value: '(you can put a target here)',
      // });

      return menuItems;
    }

    static compileInfo = {
      ir: {

        currentThread(generator, block) {
          return {
            kind: 'input',
          };
        },

        currentThreadIdx(generator, block) {
          return {
            kind: 'input',
          };
        },

        threadAt(generator, block) {
          return {
            kind: 'input',
            args: {
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          };
        },



        builderNoReturn(generator, block) {
          return {
            kind: 'stack',
            blockId: block.id,
            args: {
              TARGET: generator.descendInputOfBlock(block, 'TARGET'),
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          }
        },

        builder(generator, block) {
          return {
            kind: 'input',
            blockId: block.id,
            args: {
              TARGET: generator.descendInputOfBlock(block, 'TARGET'),
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          }
        },



        killThread(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              THREAD: generator.descendInputOfBlock(block, 'THREAD'),
            }
          };
        },

        pauseThread(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              THREAD: generator.descendInputOfBlock(block, 'THREAD'),
            }
          };
        },

        unpauseThread(generator, block) {
          return {
            kind: 'stack',
            args: {
              THREAD: generator.descendInputOfBlock(block, 'THREAD'),
            }
          };
        },



        yield(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
          };
        },

        multiYield(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              TIMES: generator.descendInputOfBlock(block, 'TIMES'),
            }
          };
        },

        yieldBack(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
          };
        },

        yieldToThread(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              ACTIVETHREAD: generator.descendInputOfBlock(block, 'ACTIVETHREAD'),
            }
          };
        },

        yieldToIndex(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              ACTIVEINDEX: generator.descendInputOfBlock(block, 'ACTIVEINDEX'),
            }
          };
        },

        yieldToEnd(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
          };
        },



        broadcastAt(generator, block) {
          return {
            kind: 'stack',
            args: {
              MESSAGE: generator.descendInputOfBlock(block, 'MESSAGE'),
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          };
        },

        broadcastAtAndWait(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              MESSAGE: generator.descendInputOfBlock(block, 'MESSAGE'),
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          };
        },

        broadcastAtomic(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              MESSAGE: generator.descendInputOfBlock(block, 'MESSAGE'),
            }
          };
        },



        setRunningThreadsActiveThread(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              THREADS: generator.descendInputOfBlock(block, 'THREADS'),
              ACTIVETHREAD: generator.descendInputOfBlock(block, 'ACTIVETHREAD'),
            }
          };
        },

        setRunningThreadsActiveIndex(generator, block) {
          generator.script.yields = true;

          return {
            kind: 'stack',
            args: {
              THREADS: generator.descendInputOfBlock(block, 'THREADS'),
              ACTIVEINDEX: generator.descendInputOfBlock(block, 'ACTIVEINDEX'),
            }
          };
        },

        moveThread(generator, block) {
          return {
            kind: 'stack',
            args: {
              THREAD: generator.descendInputOfBlock(block, 'THREAD'),
              INDEX: generator.descendInputOfBlock(block, 'INDEX'),
            }
          };
        },

        swapThreads(generator, block) {
          return {
            kind: 'stack',
            args: {
              THREADONE: generator.descendInputOfBlock(block, 'THREADONE'),
              THREADTWO: generator.descendInputOfBlock(block, 'THREADTWO'),
            }
          };
        },



        repeatAtomic(generator, block) {
          return {
            kind: 'stack',
            args: {
              TIMES: generator.descendInputOfBlock(block, 'TIMES'),
              SUBSTACK: generator.descendSubstack(block, 'SUBSTACK'),
            }
          };
        },

        repeatUntilAtomic(generator, block) {
          return {
            kind: 'stack',
            args: {
              CONDITION: generator.descendInputOfBlock(block, 'CONDITION'),
              SUBSTACK: generator.descendSubstack(block, 'SUBSTACK'),
            }
          };
        },

        repeatWhileAtomic(generator, block) {
          return {
            kind: 'stack',
            args: {
              CONDITION: generator.descendInputOfBlock(block, 'CONDITION'),
              SUBSTACK: generator.descendSubstack(block, 'SUBSTACK'),
            }
          };
        },

        repeatForeverAtomic(generator, block) {
          return {
            kind: 'stack',
            args: {
              SUBSTACK: generator.descendSubstack(block, 'SUBSTACK'),
            }
          };
        },



        getWarpMode(generator, block) {
          return {
            kind: 'input',
          };
        },

        setWarpModeFor(generator, block) {
          return {
            kind: 'stack',
            args: {
              SUBSTACK: generator.descendSubstack(block, 'SUBSTACK'),
            },
            constants: {
              SETBOOLEAN: block.fields.SETBOOLEAN.value,
            },
          };
        },

      },
      js: {

        currentThread(node, compiler, imports) {
          let source = '';

          source += `(`;

          source += `new vm.SoupThreads.Type(thread)`;

          source += `)`;

          return new imports.TypedInput(source, imports.TYPE_UNKNOWN);
        },

        currentThreadIdx(node, compiler, imports) {
          let source = '';

          source += compiler.script.yields ? `(yield* (function*(){` : `(function(){`;

          let activeIndex = compiler.localVariables.next();
          source += `let ${activeIndex} = vm.SoupThreadsUtil.getCurrentThreadIndex(thread);`;
          source += `return ${activeIndex} === -1 ? '' : ${activeIndex};`;

          source += compiler.script.yields ? `})())` : `})()`; // no semicolon

          return new imports.TypedInput(source, imports.TYPE_NUMBER);
        },

        threadAt(node, compiler, imports) {
          let source = '';

          source += compiler.script.yields ? `(yield* (function*(){` : `(function(){`;

          let INDEX = compiler.localVariables.next();
          source += `let ${INDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.INDEX).asUnknown()}, thread);`;

          source += `if (${INDEX} < 0 || ${INDEX} >= runtime.threads.length) {`;
          source += `return new vm.SoupThreads.Type();`;
          source += `}`;

          source += `return new vm.SoupThreads.Type(runtime.threads[${INDEX}]);`;

          source += compiler.script.yields ? `})())` : `})()`; // no semicolon

          return new imports.TypedInput(source, imports.TYPE_UNKNOWN);
        },



        _builderCore(node, compiler, imports) {
          let source = '';

          // Stolen from Controls Expansion
          /*
          if (util.thread.target.blocks.getBranch(util.thread.peekStack(), 0)) {
            util.sequencer.runtime._pushThread(
              util.thread.target.blocks.getBranch(util.thread.peekStack(), 0),
              util.target,
              {}
            );
          }
          */

          // absolutely no chance this works :D


          let rawThread = compiler.localVariables.next();
          source += `let ${rawThread} = null;`;

          let TARGET = compiler.localVariables.next();
          source += `let ${TARGET} = vm.SoupThreadsUtil.handleTargetInput(${compiler.descendInput(node.args.TARGET).asUnknown()}, target);`;

          // insertMode = true, absoluteMode = false, constrain = true
          let INDEX = compiler.localVariables.next();
          source += `let ${INDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.INDEX).asUnknown()}, thread, true, false, true);`;

          source += `if (${TARGET} !== null) {`;

          let rawTarget = compiler.localVariables.next();
          source += `let ${rawTarget} = runtime.getTargetById(${TARGET});`;

          let branch = compiler.localVariables.next();
          source += `let ${branch} = thread.blockContainer.getBranch(${JSON.stringify(node.blockId)}, 0);`;
          source += `if (${branch}) {`;


          // Create the thread.

          source += `${rawThread} = runtime._pushThread(${branch}, ${rawTarget}, {targetBlockLocation: thread.blockContainer});`;

          // Move the thread.
          // Because the new thread was pushed to the end of the array, we will
          // always be moving it backwards (or to the same position) here.

          // Remove the old reference to the thread.
          // The new thread will always be at the end of the array, so we remove the last element.
          source += `runtime.threads.splice(-1, 1);`;
          // Insert the thread.
          source += `runtime.threads.splice(${INDEX}, 0, ${rawThread});`;

          // Update activeThreadIndex if the active thread moved.
          // This is only done if we are in the execution phase, because otherwise `activeThreadIndex` would be uninitialized.

          source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          source += `if (${INDEX} <= runtime.sequencer.activeThreadIndex) {`;
          // The active thread was indirectly moved.
          source += `runtime.sequencer.activeThreadIndex += 1;`;
          source += `}`;

          source += `}`;


          source += `}`;

          source += `}`;


          return {
            source,
            rawThread,
          };
        },

        builderNoReturn(node, compiler, imports) {
          let compiledBuilderCore = SoupThreadsExtension.compileInfo.js._builderCore(node, compiler, imports);
          compiler.source += compiledBuilderCore.source;
        },

        builder(node, compiler, imports) {
          let source = '';

          source += compiler.script.yields ? `(yield* (function*(){` : `(function(){`;

          let compiledBuilderCore = SoupThreadsExtension.compileInfo.js._builderCore(node, compiler, imports);
          source += compiledBuilderCore.source;
          source += `return new vm.SoupThreads.Type(${compiledBuilderCore.rawThread});`;

          source += compiler.script.yields ? `})())` : `})()`; // no semicolon

          return new imports.TypedInput(source, imports.TYPE_UNKNOWN);
        },



        killThread(node, compiler, imports) {
          let THREAD = compiler.localVariables.next();
          compiler.source += `let ${THREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREAD).asUnknown()});`;

          // No need to kill if it is the active thread and is orphaned, hence `true` flag
          compiler.source += `if (${THREAD}.isAlive(true)) {`;

          // Sets isKilled to true, sets status to STATUS_DONE, clears some other properties
          compiler.source += `runtime._stopThread(${THREAD}.thread);`;

          compiler.source += `}`;

          // Yield if active thread was killed (or was attempted to be killed).
          compiler.source += `if (${THREAD}.thread === thread) {`;
          compiler.source += `yield;`;
          compiler.source += `}`;
        },

        pauseThread(node, compiler, imports) {
          let THREAD = compiler.localVariables.next();
          compiler.source += `let ${THREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREAD).asUnknown()});`;

          compiler.source += `if (${THREAD}.thread !== null && !${THREAD}.thread.soupThreadsPaused) {`;
          compiler.source += `vm.SoupThreadsUtil.pauseThreadAsSoupThreads.call(${THREAD}.thread);`;
          compiler.source += `}`;

          // Yield if active thread was paused (or was attempted to be paused).
          compiler.source += `if (${THREAD}.thread === thread) {`;
          compiler.source += `yield;`;
          compiler.source += `}`;
        },

        unpauseThread(node, compiler, imports) {
          let THREAD = compiler.localVariables.next();
          compiler.source += `let ${THREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREAD).asUnknown()});`;

          compiler.source += `if (${THREAD}.thread !== null && ${THREAD}.thread.soupThreadsPaused) {`;
          compiler.source += `vm.SoupThreadsUtil.unpauseThreadAsSoupThreads.call(${THREAD}.thread);`;
          compiler.source += `}`;
        },



        yield(node, compiler, imports) {
          compiler.source += `yield;`;
        },

        multiYield(node, compiler, imports) {
          let i = compiler.localVariables.next();
          compiler.source += `for (let ${i} = 0; ${i} < (${compiler.descendInput(node.args.TIMES).asNumber()}); ${i}++) {`;
          compiler.source += `yield;`
          compiler.source += `}`;
        },

        yieldBack(node, compiler, imports) {
          // Will do nothing if not in the execution phase, because `activeThreadIndex` is uninitialized.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.
          // Will yield to current thread if the current thread is at the start.
          compiler.source += `if (runtime.sequencer.activeThreadIndex > 0) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex -= 2;`;
          compiler.source += `} else {`;
          // Yield to current thread
          compiler.source += `runtime.sequencer.activeThreadIndex--;`;
          compiler.source += `}`;

          compiler.source += `yield;`;

          compiler.source += `}`;
        },

        yieldToThread(node, compiler, imports) {
          // Will skip special behavior and yield normally if not in execution phase, because `activeThreadIndex` is uninitialized.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          let ACTIVETHREAD = compiler.localVariables.next();
          compiler.source += `let ${ACTIVETHREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.ACTIVETHREAD).asUnknown()});`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.

          let threadIndex = compiler.localVariables.next();
          compiler.source += `let ${threadIndex};`;
          compiler.source += `if (${ACTIVETHREAD}.thread !== null && (${threadIndex} = runtime.threads.indexOf(${ACTIVETHREAD}.thread)) !== -1) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = ${threadIndex} - 1;`;
          compiler.source += `} else {`;
          // Fall back to yielding to end of tick.
          compiler.source += `runtime.sequencer.activeThreadIndex = runtime.threads.length - 1;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `yield;`;
        },

        yieldToIndex(node, compiler, imports) {
          // Will skip special behavior and yield normally if not in execution phase, because `activeThreadIndex` is uninitialized.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          let ACTIVEINDEX = compiler.localVariables.next();
          compiler.source += `let ${ACTIVEINDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.ACTIVEINDEX).asUnknown()}, thread);`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.

          compiler.source += `if (${ACTIVEINDEX} < 0) {`;
          // yield to first thread
          compiler.source += `runtime.sequencer.activeThreadIndex = -1;`;
          compiler.source += `} else if (${ACTIVEINDEX} >= runtime.threads.length) {`;
          // yield to end of tick
          compiler.source += `runtime.sequencer.activeThreadIndex = runtime.threads.length - 1;`;
          compiler.source += `} else {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = ${ACTIVEINDEX} - 1;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `yield;`;
        },

        yieldToEnd(node, compiler, imports) {
          // Will skip special behavior and yield normally if not in execution phase, because `activeThreadIndex` is uninitialized.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.
          compiler.source += `runtime.sequencer.activeThreadIndex = runtime.threads.length - 1;`;

          compiler.source += `}`;

          compiler.source += `yield;`;
        },



        broadcastAt(node, compiler, imports, wait = false, atomic = false) {
          // Will do nothing if not in the execution phase, because `activeThreadIndex` is uninitialized.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          let INDEX = compiler.localVariables.next();
          if (atomic) {
            // Insert new threads immediately before the active thread if atomic mode is enabled
            compiler.source += `let ${INDEX} = runtime.sequencer.activeThreadIndex;`;
          } else {
            // insertMode = true, absoluteMode = false, constrain = true
            compiler.source += `let ${INDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.INDEX).asUnknown()}, thread, true, false, true);`;
          }

          // Threads can be added to the end of the threads array, or overwrite threads in the middle of the array (when restarting a thread).
          let newThreads = compiler.localVariables.next();
          compiler.source += `let ${newThreads} = runtime.startHats('event_whenbroadcastreceived', {BROADCAST_OPTION: ${compiler.descendInput(node.args.MESSAGE).asString()}});`;

          // Temporarily remove all new threads from the threads array.

          let rawThread = compiler.localVariables.next();
          compiler.source += `for (let ${rawThread} of ${newThreads}) {`;

          let threadIndex = compiler.localVariables.next();
          compiler.source += `let ${threadIndex} = runtime.threads.indexOf(${rawThread});`;
          compiler.source += `if (${threadIndex} !== -1) {`;

          // Remove the thread.
          compiler.source += `runtime.threads.splice(${threadIndex}, 1);`;

          // Update activeThreadIndex if necessary.
          compiler.source += `if (${threadIndex} < runtime.sequencer.activeThreadIndex) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex--;`;
          compiler.source += `}`;

          // Update INDEX if necessary.
          compiler.source += `if (${threadIndex} < ${INDEX}) {`;
          compiler.source += `${INDEX}--;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `}`;

          // Insert threads at the specified index.

          let i = compiler.localVariables.next();
          compiler.source += `for (let ${i} = 0; ${i} < ${newThreads}.length; ${i}++) {`;

          // Insert the thread.
          compiler.source += `runtime.threads.splice(${INDEX} + ${i}, 0, ${newThreads}[${i}]);`

          // Update activeThreadIndex if necessary.
          compiler.source += `if (${INDEX} + ${i} <= runtime.sequencer.activeThreadIndex) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex++;`;
          compiler.source += `}`;

          compiler.source += `}`;

          // Yield to first new thread (if atomic mode).
          if (atomic) {
            // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.
            compiler.source += `runtime.sequencer.activeThreadIndex = ${INDEX} - 1;`;
            compiler.source += `yield;`;
          }

          // Wait for threads to finish (if wait mode).
          if (wait) {
            compiler.source += `while (true) {`;

            // Check if all threads are dead.

            let allDone = compiler.localVariables.next();
            compiler.source += `let ${allDone} = true;`;
            compiler.source += `for (let ${rawThread} of ${newThreads}) {`;

            compiler.source += `if (vm.SoupThreads.Type.isAlive(${rawThread}, false)) {`;
            compiler.source += `${allDone} = false;`;
            compiler.source += `break;`;
            compiler.source += `}`;

            compiler.source += `}`;

            // Finish if all threads are dead.
            compiler.source += `if (${allDone}) {`;
            compiler.source += `break;`;
            compiler.source += `}`;

            // Yield otherwise.
            compiler.source += `yield;`;

            compiler.source += `}`;
          }

          compiler.source += `}`;
        },

        broadcastAtAndWait(node, compiler, imports) {
          // wait = true
          SoupThreadsExtension.compileInfo.js.broadcastAt(node, compiler, imports, true);
        },

        broadcastAtomic(node, compiler, imports) {
          // wait = false, atomic = true
          SoupThreadsExtension.compileInfo.js.broadcastAt(node, compiler, imports, false, true);
        },



        setRunningThreadsActiveThread(node, compiler, imports) {
          let THREADS = compiler.localVariables.next();
          compiler.source += `let ${THREADS} = vm.jwArray.Type.toArray(${compiler.descendInput(node.args.THREADS).asUnknown()}).array;`;
          let thread = compiler.localVariables.next();
          compiler.source += `${THREADS} = ${THREADS}.map((${thread}) => (vm.SoupThreads.Type.toThread(${thread})).${thread});`;
          compiler.source += `${THREADS} = Array.from(new Set(${THREADS}));`;
          let rawThread = compiler.localVariables.next();
          compiler.source += `${THREADS} = ${THREADS}.filter((${rawThread}) => (${rawThread} !== null && runtime.threads.includes(${rawThread})));`;

          // Completely replace threads array via mutating only.
          compiler.source += `runtime.threads.splice(0, runtime.threads.length, ...${THREADS});`;

          let ACTIVETHREAD = compiler.localVariables.next();
          compiler.source += `let ${ACTIVETHREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.ACTIVETHREAD).asUnknown()});`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.

          // Will yield normally if not in execution phase, because `activeThreadIndex` is uninitialized; it is assumed
          // that this is a predicate step, so this will move to the first thread after all predicate steps for the
          // frame are finished.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          compiler.source += `let threadIndex;`;
          compiler.source += `if (${ACTIVETHREAD}.thread !== null && (threadIndex = runtime.threads.indexOf(${ACTIVETHREAD}.thread)) !== -1) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = threadIndex - 1;`;
          compiler.source += `} else {`;
          // Fall back to yielding to end of tick.
          compiler.source += `runtime.sequencer.activeThreadIndex = runtime.threads.length - 1;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `yield;`;
        },

        setRunningThreadsActiveIndex(node, compiler, imports) {
          let THREADS = compiler.localVariables.next();
          compiler.source += `let ${THREADS} = vm.jwArray.Type.toArray(${compiler.descendInput(node.args.THREADS).asUnknown()}).array;`;
          let thread = compiler.localVariables.next();
          compiler.source += `${THREADS} = ${THREADS}.map((${thread}) => (vm.SoupThreads.Type.toThread(${thread})).${thread});`;
          compiler.source += `${THREADS} = Array.from(new Set(${THREADS}));`;
          let rawThread = compiler.localVariables.next();
          compiler.source += `${THREADS} = ${THREADS}.filter((${rawThread}) => (${rawThread} !== null && runtime.threads.includes(${rawThread})));`;

          // Completely replace threads array via mutating only.
          compiler.source += `runtime.threads.splice(0, runtime.threads.length, ...${THREADS});`;

          // Only handle index input after replacing threads array so that length calculations are correct.
          // insertMode = false, absoluteMode = true
          let ACTIVEINDEX = compiler.localVariables.next();
          compiler.source += `let ${ACTIVEINDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.ACTIVEINDEX).asUnknown()}, thread, false, true);`;

          // activeThreadIndex is incremented immediately after yield, so it is set to 1 less than the desired value.

          // Will yield normally if not in execution phase, because `activeThreadIndex` is uninitialized; it is assumed
          // that this is a predicate step, so this will move to the first thread after all predicate steps for the
          // frame are finished.
          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          compiler.source += `if (${ACTIVEINDEX} < 0) {`;
          // yield to first thread
          compiler.source += `runtime.sequencer.activeThreadIndex = -1;`;
          compiler.source += `} else if (${ACTIVEINDEX} >= runtime.threads.length) {`;
          // yield to end of tick
          compiler.source += `runtime.sequencer.activeThreadIndex = runtime.threads.length - 1;`;
          compiler.source += `} else {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = ${ACTIVEINDEX} - 1;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `yield;`;
        },

        moveThread(node, compiler, imports) {
          let THREAD = compiler.localVariables.next();
          compiler.source += `let ${THREAD} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREAD).asUnknown()});`;

          let threadIndex = compiler.localVariables.next();
          compiler.source += `let ${threadIndex};`;
          compiler.source += `if (${THREAD}.thread !== null && (${threadIndex} = runtime.threads.indexOf(${THREAD}.thread)) !== -1) {`;
          // insertMode = true, absoluteMode = false, constrain = true
          let INDEX = compiler.localVariables.next();
          compiler.source += `let ${INDEX} = vm.SoupThreadsUtil.handleIndexInput(${compiler.descendInput(node.args.INDEX).asUnknown()}, thread, true, false, true);`;

          // Move the thread

          compiler.source += `if (${INDEX} <= ${threadIndex}) {`;

          // Moving backwards (or to the same position)
          // Remove the old reference to the thread.
          compiler.source += `runtime.threads.splice(${threadIndex}, 1);`;
          // Insert the thread.
          compiler.source += `runtime.threads.splice(${INDEX}, 0, ${THREAD}.thread);`;

          compiler.source += `} else {`;

          // Moving forwards
          // Insert the thread.
          compiler.source += `runtime.threads.splice(${INDEX}, 0, ${THREAD}.thread);`;
          // Remove the old reference to the thread.
          compiler.source += `runtime.threads.splice(${threadIndex}, 1);`;

          compiler.source += `}`;

          // Update activeThreadIndex if the active thread moved
          // This is only done if we are in the execution phase, because otherwise `activeThreadIndex` would be uninitialized.

          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          compiler.source += `if (${threadIndex} === runtime.sequencer.activeThreadIndex) {`;
          // The active thread was directly moved.
          compiler.source += `runtime.sequencer.activeThreadIndex = ${INDEX};`;
          compiler.source += `} else if (${INDEX} <= runtime.sequencer.activeThreadIndex) {`;
          // The active thread was indirectly moved.
          compiler.source += `runtime.sequencer.activeThreadIndex += 1;`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `}`;
        },

        swapThreads(node, compiler, imports) {
          let THREADONE = compiler.localVariables.next();
          compiler.source += `let ${THREADONE} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREADONE).asUnknown()});`;
          let THREADTWO = compiler.localVariables.next();
          compiler.source += `let ${THREADTWO} = vm.SoupThreads.Type.toThread(${compiler.descendInput(node.args.THREADTWO).asUnknown()});`;

          compiler.source += `if (${THREADONE}.thread !== null && ${THREADTWO}.thread !== null) {`;
          let threadIndex1 = compiler.localVariables.next();
          compiler.source += `let ${threadIndex1} = runtime.threads.indexOf(${THREADONE}.thread);`;
          let threadIndex2 = compiler.localVariables.next();
          compiler.source += `let ${threadIndex2} = runtime.threads.indexOf(${THREADTWO}.thread);`;

          compiler.source += `if (${threadIndex1} !== -1 && ${threadIndex2} !== -1 && ${threadIndex1} !== ${threadIndex2}) {`;

          // Swap threads
          compiler.source += `runtime.threads[${threadIndex1}] = ${THREADTWO}.thread;`;
          compiler.source += `runtime.threads[${threadIndex2}] = ${THREADONE}.thread;`;

          compiler.source += `if (runtime.soupThreadsRuntimePhase === vm.SoupThreadsUtil.RuntimePhase.EXECUTION) {`;

          // Update activeThreadIndex if the active thread moved
          // This is only done if we are in the execution phase, because otherwise `activeThreadIndex` would be uninitialized.
          compiler.source += `if (runtime.sequencer.activeThreadIndex === ${threadIndex1}) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = ${threadIndex2};`;
          compiler.source += `} else if (runtime.sequencer.activeThreadIndex === ${threadIndex2}) {`;
          compiler.source += `runtime.sequencer.activeThreadIndex = ${threadIndex1};`;
          compiler.source += `}`;

          compiler.source += `}`;

          compiler.source += `}`;
          compiler.source += `}`;
        },



        repeatAtomic(node, compiler, imports) {
          let i = compiler.localVariables.next();
          compiler.source += `for (let ${i} = 0; ${i} < (${compiler.descendInput(node.args.TIMES).asNumber()}); ${i}++) {`;

          compiler.descendStack(node.args.SUBSTACK, new imports.Frame(true, 'soupThreads.repeatAtomic')); // true means this is a loop

          if (runtime.compilerOptions.warpTimer) {
            compiler.source += `if (isStuck()) {`;
            compiler.source += `yield;`;
            compiler.source += `}`;
          }

          compiler.source += `}`;
        },

        repeatUntilAtomic(node, compiler, imports) {
          compiler.source += `while (!(${compiler.descendInput(node.args.CONDITION).asBoolean()})) {`;

          compiler.descendStack(node.args.SUBSTACK, new imports.Frame(true, 'soupThreads.repeatUntilAtomic')); // true means this is a loop

          if (runtime.compilerOptions.warpTimer) {
            compiler.source += `if (isStuck()) {`;
            compiler.source += `yield;`;
            compiler.source += `}`;
          }

          compiler.source += `}`;
        },

        repeatWhileAtomic(node, compiler, imports) {
          compiler.source += `while (${compiler.descendInput(node.args.CONDITION).asBoolean()}) {`;

          compiler.descendStack(node.args.SUBSTACK, new imports.Frame(true, 'soupThreads.repeatWhileAtomic')); // true means this is a loop

          if (runtime.compilerOptions.warpTimer) {
            compiler.source += `if (isStuck()) {`;
            compiler.source += `yield;`;
            compiler.source += `}`;
          }

          compiler.source += `}`;
        },

        repeatForeverAtomic(node, compiler, imports) {
          compiler.source += `while (true) {`;

          compiler.descendStack(node.args.SUBSTACK, new imports.Frame(true, 'soupThreads.repeatForeverAtomic')); // true means this is a loop

          if (runtime.compilerOptions.warpTimer) {
            compiler.source += `if (isStuck()) {`;
            compiler.source += `yield;`;
            compiler.source += `}`;
          }

          compiler.source += `}`;
        },



        getWarpMode(node, compiler, imports) {
          let source = '';

          source += `${JSON.stringify(compiler.isWarp)}`;

          return new imports.TypedInput(source, imports.TYPE_BOOLEAN);
        },

        setWarpModeFor(node, compiler, imports) {
          let dropdown = node.constants.SETBOOLEAN;
          
          let oldWarp = compiler.isWarp;
          compiler.isWarp = (dropdown === 'enable');
          compiler.descendStack(node.args.SUBSTACK, new imports.Frame(false, 'soupThreads.setWarpModeFor')); // false means this is not a loop
          compiler.isWarp = oldWarp;
        },

      },
    };



    /*
    currentThread({}, util) {
      return new ThreadType(util.sequencer.activeThread);
    }

    currentThreadIdx({}, util) {
      if (util.sequencer.activeThread === null) {
        return '';
      }
      return util.sequencer.activeThreadIndex + 1;
    }
    */

    nullThread({}, util) {
      return new ThreadType();
    }

    /*
    threadAt({INDEX}, util) {
      INDEX = SoupThreadsUtil.handleIndexInput(INDEX);

      if (INDEX < 0 || INDEX >= runtime.threads.length) {
        return new ThreadType();
      }

      return new ThreadType(runtime.threads[INDEX]);
    }
    */



    getTarget({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return '';
      }
      return new jwTargets.Type(THREAD.thread.target.id);
    }

    getId({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.getId();
    }

    getIndex({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return '';
      }

      let threadIndex;
      if ((threadIndex = runtime.threads.indexOf(THREAD.thread)) !== -1) {
        return threadIndex + 1;
      }

      return '';
    }

    getStatus({THREAD, STATUSFORMAT}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return '';
      }

      if (STATUSFORMAT === 'text') {
        return ThreadStatus[THREAD.thread.status];
      }
      if (STATUSFORMAT === 'internal name') {
        return ThreadStatusInternalNames[THREAD.thread.status];
      }
      return THREAD.thread.status;
    }

    getOriginalStatus({THREAD, STATUSFORMAT}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return '';
      }

      let status = THREAD.getUnpausedStatus();

      if (STATUSFORMAT === 'text') {
        return ThreadStatus[status];
      }
      if (STATUSFORMAT === 'internal name') {
        return ThreadStatusInternalNames[status];
      }
      return status;
    }

    getHeader({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.getHeader();
    }



    getThreadVar({THREAD, VARIABLE}, util) {
      THREAD = ThreadType.toThread(THREAD);
      VARIABLE = Scratch.Cast.toString(VARIABLE);

      if (THREAD.thread === null) {
        return '';
      }

      let variables = THREAD.thread.soupThreadVariables;
      return variables.has(VARIABLE) ? variables.get(VARIABLE) : '';
    }

    setThreadVar({THREAD, VARIABLE, VALUE}, util) {
      THREAD = ThreadType.toThread(THREAD);
      VARIABLE = Scratch.Cast.toString(VARIABLE);

      if (THREAD.thread === null) {
        return;
      }

      let variables = THREAD.thread.soupThreadVariables;
      variables.set(VARIABLE, VALUE);
    }

    getThreadVarNames({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return new jwArray.Type([]);
      }

      let variables = THREAD.thread.soupThreadVariables;
      return new jwArray.Type(Array.from(variables.keys()));
    }

    deleteThreadVar({THREAD, VARIABLE}, util) {
      THREAD = ThreadType.toThread(THREAD);
      VARIABLE = Scratch.Cast.toString(VARIABLE);

      if (THREAD.thread === null) {
        return;
      }

      let variables = THREAD.thread.soupThreadVariables;
      variables.delete(VARIABLE);
    }



    isThread({VALUE}, util) {
      return VALUE instanceof ThreadType;
    }

    threadsEqual({THREADONE, THREADTWO}, util) {
      THREADONE = ThreadType.toThread(THREADONE);
      THREADTWO = ThreadType.toThread(THREADTWO);

      // This is reliable because any given raw thread may only have one associated thread wrapper,
      // i.e. if two thread wrappers are created for the same raw thread, they are the same wrapper.
      return THREADONE === THREADTWO;
    }

    isNull({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.thread === null;
    }

    isRunning({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.isAlive(false);
    }

    isFinished({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.isExitedNaturally(false);
    }

    isKilled({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.isKilled(false);
    }

    isPaused({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return false;
      }
      return THREAD.thread.soupThreadsPaused ?? false;
    }

    isLimbo({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.isLimbo(false);
    }

    isOrphaned({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      return THREAD.isOrphaned();
    }

    isMonitor({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return false;
      }
      return THREAD.thread.updateMonitor;
    }

    isExecutableHat({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return false;
      }
      return THREAD.thread.executableHat;
    }

    isStackClick({THREAD}, util) {
      THREAD = ThreadType.toThread(THREAD);

      if (THREAD.thread === null) {
        return false;
      }
      return THREAD.thread.stackClick;
    }



    getLastBroadcastThreads({}, util) {
      return new jwArray.Type(
        runtime.soupThreadsLastBroadcastRawThreads
        .map((rawThread) => (new ThreadType(rawThread)))
      );
    }

    getLastBroadcastFirstThread({}, util) {
      if (runtime.soupThreadsLastBroadcastRawThreads.length === 0) {
        return new ThreadType();
      }
      return new ThreadType(runtime.soupThreadsLastBroadcastRawThreads[0]);
    }



    getThreads({}, util) {
      return new jwArray.Type(
        runtime.threads
        .map((rawThread) => (new ThreadType(rawThread)))
      );
    }

    getThreadsInTarget({TARGET}, util) {
      TARGET = SoupThreadsUtil.handleTargetInput(TARGET, util.target);

      if (TARGET === null) {
        return new jwArray.Type();
      }

      return new jwArray.Type(
        runtime.threads
        .filter((rawThread) => (rawThread.target.id === TARGET))
        .map((rawThread) => (new ThreadType(rawThread)))
      );
    }



    isPredicateStep({}, util) {
      // We assume that this is a predicate step if not currently in the execution phase.
      return runtime.soupThreadsRuntimePhase !== RuntimePhase.EXECUTION;
    }

    getRuntimePhase({STATUSFORMAT}, util) {
      if (STATUSFORMAT === 'text') {
        return RuntimePhaseText[runtime.soupThreadsRuntimePhase];
      }
      if (STATUSFORMAT === 'internal name') {
        return RuntimePhaseInternalName[runtime.soupThreadsRuntimePhase];
      }
      return runtime.soupThreadsRuntimePhase;
    }



    getTickOverall({}, util) {
      return runtime.soupThreadsTickFromInit ?? 0;
    }

    getFrameOverall({}, util) {
      return runtime.soupThreadsFrameFromInit ?? 0;
    }

    getTick({}, util) {
      return runtime.soupThreadsTickFromStart ?? 0;
    }

    getFrame({}, util) {
      return runtime.soupThreadsFrameFromStart ?? 0;
    }

    getTickInFrame({}, util) {
      return runtime.soupThreadsTickWithinFrame ?? 0;
    }



    getGraphicsUpdated({}, util) {
      return runtime.redrawRequested;
    }

    setGraphicsUpdated({VALUE}, util) {
      VALUE = Scratch.Cast.toBoolean(VALUE);

      runtime.redrawRequested = VALUE;
    }



    getFrameTime({}, util) {
      return runtime.currentStepTime / 1000;
    }

    getLastFrameMeasuredTime({}, util) {
      if (runtime.soupThreadsExecuteStartTime === null || runtime.soupThreadsLastExecuteStartTime === null) {
        return 0;
      }
      return (runtime.soupThreadsExecuteStartTime - runtime.soupThreadsLastExecuteStartTime) / 1000;
    }

    getWorkTime({}, util) {
      // Fall back to calculating work time immediately instead of at the start of the frame
      return (util.sequencer.soupThreadsWorkTime ?? 0.75 * runtime.currentStepTime) / 1000;
    }

    getLastFrameMeasuredWorkTime({}, util) {
      if (runtime.soupThreadsLastExecuteStartTime === null || runtime.soupThreadsLastExecuteEndTime === null) {
        return 0;
      }
      return (runtime.soupThreadsLastExecuteEndTime - runtime.soupThreadsLastExecuteStartTime) / 1000;
    }

    getWorkTimer({}, util) {
      return util.sequencer.timer.timeElapsed() / 1000;
    }

    setWorkTimer({TIME}, util) {
      TIME = Scratch.Cast.toNumber(TIME);

      // Allow infinite values for now
      // if (!Number.isFinite(TIME)) {
      //   return;
      // }

      if (util.sequencer.timer._pausedTime !== null) {
        util.sequencer.timer._pausedTime = TIME * 1000;
      } else {
        util.sequencer.timer.startTime = util.sequencer.timer.relativeTime() - TIME * 1000;
      }
    }

  }

  // Load extension
  if (Array.from(vm.extensionManager._loadedExtensions.keys()).includes('soupThreads')) {
    console.warn('Soup\'s Threads extension attempted to be loaded while already present in the project; ignoring');
  } else {
    if (Scratch.extensions.isPenguinMod && !Scratch.extensions.isDinosaurMod) {
      if (Scratch.extensions.unsandboxed) {
        Scratch.extensions.register(new SoupThreadsExtension());
      } else {
        alert('Please load Threads unsandboxed.');
        throw new Error('Soup\'s Threads extension attempted to be loaded sandboxed');
      }
    } else {
      alert('Threads only supports PenguinMod.');
      throw new Error('Soup\'s Threads extension attempted to be loaded outside of PenguinMod');
    }
  }

})(Scratch);
