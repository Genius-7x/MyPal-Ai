// js/adaptive.js
// Handles adaptive progress tracking across phases of MyPal AI

const Adaptive = (() => {
    const STORAGE_KEY = "mypalAI_adaptive";

    // Default scores
    let state = {
        phase1: 80,   // Already at 80%
        phase2: 55,   // Slightly improved from last 50%
        phase3: 10,   // Still in early planning
        lastUpdated: new Date().toISOString()
    };

    // Thresholds for completion (editable)
    const thresholds = {
        phase1: 100,
        phase2: 100,
        phase3: 100
    };

    // Load saved state from localStorage
    function load() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            state = JSON.parse(saved);
        }
    }

    // Save state to localStorage
    function save() {
        state.lastUpdated = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    // Get current progress snapshot
    function getProgress() {
        return { ...state };
    }

    // Update a specific phase by delta (positive or negative)
    function updatePhase(phase, delta) {
        if (!state[phase] && state[phase] !== 0) return; // skip invalid
        state[phase] = Math.min(thresholds[phase], Math.max(0, state[phase] + delta));
        save();
    }

    // Set a phase to exact value
    function setPhase(phase, value) {
        if (!state[phase] && state[phase] !== 0) return;
        state[phase] = Math.min(thresholds[phase], Math.max(0, value));
        save();
    }

    // Reset everything
    function reset() {
        state = {
            phase1: 0,
            phase2: 0,
            phase3: 0,
            lastUpdated: new Date().toISOString()
        };
        save();
    }

    // Check if a phase is complete
    function isComplete(phase) {
        return state[phase] >= thresholds[phase];
    }

    // --- Public API ---
    return {
        load,
        save,
        getProgress,
        updatePhase,
        setPhase,
        reset,
        isComplete
    };
})();

// Auto-load state on script import
Adaptive.load();

// Example usage in console:
// Adaptive.getProgress()
// Adaptive.updatePhase("phase2", 5)
// Adaptive.isComplete("phase1")
