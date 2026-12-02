// onActivity reports changes in actual playback; loading and waiting are inactive.
// onFailure receives {type, src, error?}. Only a normal ended event calls onEnded.
export function createRecordedAudioPlayer({audio, onActivity = () => {}, onFailure = () => {}}) {
  let session = null;
  let active = false;

  function activity(value) {
    if (active === value) return;
    active = value;
    onActivity(value);
  }

  function stop() {
    if (session) {
      clearTimeout(session.timer);
      for (const [event, handler] of Object.entries(session.handlers)) {
        audio.removeEventListener(event, handler);
      }
      session = null;
    }
    audio.pause();
    activity(false);
  }

  function play(src, {onEnded} = {}) {
    stop();
    if (typeof src !== 'string' || !src.trim()) {
      onFailure({type: 'missing-source', src});
      return false;
    }
    const current = {handlers: {}, timer: null};
    function fail(type, error) {
      if (session !== current) return;
      stop();
      onFailure({type, src, ...(error === undefined ? {} : {error})});
    }
    function waitForPlayback() {
      // Repeated waiting events must not extend the same buffering deadline.
      if (current.timer !== null) return;
      current.timer = setTimeout(() => fail('timeout'), 20_000);
    }
    current.handlers = {
      playing: () => {
        if (session !== current || audio.paused || audio.ended || audio.error || audio.readyState < 3) return;
        clearTimeout(current.timer);
        current.timer = null;
        activity(true);
      },
      ended: () => {
        if (session !== current || !audio.ended) return;
        stop();
        onEnded?.();
      },
      waiting: () => {
        if (session !== current || audio.paused || audio.ended || audio.error || audio.readyState >= 3) return;
        waitForPlayback();
        activity(false);
      },
      pause: () => {
        if (audio.paused && !audio.ended) fail('paused');
      },
      error: () => {
        if (audio.error) fail('load-error', audio.error);
      },
    };
    session = current;
    for (const [event, handler] of Object.entries(current.handlers)) {
      audio.addEventListener(event, handler);
    }
    try {
      audio.playbackRate = 1;
      audio.defaultPlaybackRate = 1;
      audio.loop = false;
      audio.src = src;
      waitForPlayback();
      Promise.resolve(audio.play()).catch(error => fail('play-rejected', error));
    } catch (error) {
      fail('play-rejected', error);
      return false;
    }
    return true;
  }

  return {play, stop};
}
