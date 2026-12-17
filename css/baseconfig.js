function hasDesktopBypass() {
  const params = new URLSearchParams(window.location.search);
  const param = params.get('desktop');

  if (param === '1' || param === 'true') {
    localStorage.setItem('alabaster_force_desktop', 'true');
    return true;
  }
  if (param === '0' || param === 'false') {
    localStorage.removeItem('alabaster_force_desktop');
    return false;
  }

  return localStorage.getItem('alabaster_force_desktop') === 'true';
}

function isMobileDevice() {
  if (hasDesktopBypass()) return false;

  const ua = navigator.userAgent || '';
  const uaDataMobile = navigator.userAgentData && navigator.userAgentData.mobile === true;
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !window.MSStream;
  const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const hasFinePointer = window.matchMedia && window.matchMedia('(any-pointer: fine)').matches;
  const noHover = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth || window.screen.width;
  const smallViewport = viewportWidth <= 900;

  if (uaDataMobile || isIPadOS) return true;
  if (uaMobile && (hasTouch || coarsePointer)) return true;
  if (coarsePointer && !hasFinePointer && noHover && hasTouch && smallViewport) return true;
  return false;
}

function detectOS() {
  const ua = navigator.userAgent || '';
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  let os = 'Unknown';

  if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/CrOS/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = 'iOS';
  } else if (/Linux|X11/i.test(platform) || /Linux/i.test(ua)) {
    os = 'Linux';
  } else if (/FreeBSD/i.test(ua)) {
    os = 'FreeBSD';
  } else if (/OpenBSD/i.test(ua)) {
    os = 'OpenBSD';
  }

  if (os.toLowerCase() === 'linux') {
    return 'GNU/Linux';
  }
  return os;
}

function getAlabasterVersion() {
  const v = window.AlabasterVersion || localStorage.getItem('AlabasterVersion');
  if (!v || String(v).trim() === '' || String(v).trim().toLowerCase() === 'unknown') {
    return null;
  }
  return String(v).trim();
}

function initSettingsApp() {
  const KEYBINDS_STORAGE_KEY = 'AlabasterCustomKeybinds';

  const DEFAULT_KEYBINDS = {
    playPause: 'k',
    fullscreen: 'f',
    mute: 'm',
    seekForward: 'arrowright',
    seekBackward: 'arrowleft',
    seekForwardAlt: 'l',
    seekBackwardAlt: 'j',
    seekForwardBig: 'L',
    seekBackwardBig: 'J',
    volumeUp: 'arrowup',
    volumeDown: 'arrowdown',
    seekStart: 'home',
    seekEnd: 'end'
  };

  const keybindItems = [
    { action: 'fullscreen', title: 'Fullscreen', subtitle: 'Enter or exit fullscreen mode', icon: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>' },
    { action: 'mute', title: 'Mute / Unmute', subtitle: 'Toggle audio mute', icon: '<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>' },
    { action: 'seekForward', title: 'Seek forward (10s)', subtitle: 'Jump forward 10 seconds', icon: '<svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>' },
    { action: 'seekBackward', title: 'Seek backward (10s)', subtitle: 'Jump backward 10 seconds', icon: '<svg viewBox="0 0 24 24"><path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z"/></svg>' },
    { action: 'seekForwardAlt', title: 'Seek forward (10s, alternate)', subtitle: 'Secondary shortcut to jump forward 10 seconds', icon: '<svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>' },
    { action: 'seekBackwardAlt', title: 'Seek backward (10s, alternate)', subtitle: 'Secondary shortcut to jump backward 10 seconds', icon: '<svg viewBox="0 0 24 24"><path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z"/></svg>' },
    { action: 'seekForwardBig', title: 'Seek forward (30s)', subtitle: 'Jump forward 30 seconds (supports Shift + key)', icon: '<svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>' },
    { action: 'seekBackwardBig', title: 'Seek backward (30s)', subtitle: 'Jump backward 30 seconds (supports Shift + key)', icon: '<svg viewBox="0 0 24 24"><path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z"/></svg>' },
    { action: 'volumeUp', title: 'Volume up', subtitle: 'Increase volume by 10%', icon: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>' },
    { action: 'volumeDown', title: 'Volume down', subtitle: 'Decrease volume by 10%', icon: '<svg viewBox="0 0 24 24"><path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/></svg>' },
    { action: 'seekStart', title: 'Jump to start', subtitle: 'Seek to the beginning of the video', icon: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>' },
    { action: 'seekEnd', title: 'Jump to end', subtitle: 'Seek to the end of the video', icon: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>' }
  ];

  const mainSections = [
    {
      id: 'sec-appearance',
      title: 'Appearance & Layout',
      description: 'Control how the player looks n feels!',
      items: [
        {
          key: 'ambientState',
          title: 'Ambient mode',
          subtitle: 'Ambient light mode uses a very cool ahh effect to make watching videos more immersive by casting gentle colors from the video into your screen\'s background! and it looks amazing :3 owo',
          icon: '<svg viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>',
          defaultValue: true
        },
        {
          key: 'theaterMode',
          title: 'Theater mode',
          subtitle: 'Expand the video player across the full width of the page',
          icon: '<svg viewBox="0 0 24 24"><path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/></svg>'
        },
        {
          key: 'dont_use_alabaster_style_description_opening_fs',
          title: 'Use Description button instead of title',
          subtitle: 'YouTube doesn\'t have a description button, so for parity reasons this defaults to clicking the title. Enable this to use a dedicated Description button instead.',
          icon: '<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>',
          parity: true
        },
        {
          key: 'show_dislikes_on_full_screen_desc',
          title: 'Show dislike count in fullscreen description',
          subtitle: 'Display the video dislike count instead of the upload date in the fullscreen overlay',
          icon: '<svg viewBox="0 0 24 24"><path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z"/></svg>',
          parity: true
        },
        {
          key: 'dont_show_verified_badge_on_pop_up_description',
          title: 'Hide channel verification badge in popup description',
          subtitle: 'Omit the verified checkmark next to channel names in the fullscreen description popup',
          icon: '<svg viewBox="0 0 24 24"><path d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48-7.33 7.35z"/></svg>',
          parity: true
        },
        {
          key: 'hardcore_disable_sb',
          title: 'Disable SponsorBlock button',
          subtitle: 'Disable the SponsorBlock settings on the popup if you dont wanna see SponsorBlock ever :D',
          icon: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/></svg>'
        },
        {
          key: 'disable_alabaster_share',
          title: 'Disable share button',
          subtitle: 'Hide the share button from the video player',
          icon: '<svg viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>'
        },
        {
          key: 'alabaster_disable_keyboard_hints',
          title: 'Disable keyboard hints',
          subtitle: 'Hide the center circle icon overlay (play, pause, mute, seek, etc.) shown when using controls or shortcuts',
          icon: '<svg viewBox="0 0 24 24"><path d="M10 16.5l6-4.5-6-4.5v9zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>'
        }
      ]
    },
    {
      id: 'sec-playback',
      title: 'Playback & Queue',
      description: 'Configure playback of the player!',
      items: [
        {
          key: 'alabaster_disable_autoplay',
          title: 'Disable autoplaying video',
          subtitle: 'Prevent videos from playing automatically on load and show a play button over the player instead!',
          icon: '<svg viewBox="0 0 24 24"><path d="M8 5.19V5l11 7-2.55 1.63L8 5.19zM20 19.73l-5.11-5.11L8 7.73 4.27 4 3 5.27l5 5V19l5.33-3.4 5.4 5.4L20 19.73z"/></svg>'
        },
        {
          key: 'play_next_video_v2',
          title: 'Autoplay next video',
          subtitle: 'Automatically play the next recommended video when the current video finishes!',
          icon: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>'
        },
        {
          key: 'alabaster_use_player_autoplay_countdown_bar',
          title: 'Autoplay countdown progress bar',
          subtitle: 'Show a countdown bar along the bottom of the next video thumbnail during autoplay',
          icon: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 13H5V5h14v11zm-4 3H5v-2h10v2z"/></svg>'
        },
        {
          key: 'alabaster_autoplay_delay',
          type: 'select',
          title: 'Autoplay delay',
          subtitle: 'Set how many seconds the countdown waits before autoplaying the next video',
          icon: '<svg viewBox="0 0 24 24"><path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9a8.994 8.994 0 0 0 7.03-14.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>',
          defaultValue: '8',
          options: [
            { value: '3', label: '3s' },
            { value: '6', label: '6s' },
            { value: '8', label: '8s' },
            { value: '12', label: '12s' },
            { value: '16', label: '16s' }
          ]
        }
      ]
    },
    {
      id: 'sec-recommendations',
      title: 'Recommendations & Endscreen',
      description: 'Manage everything about recommendations!',
      items: [
        {
          key: 'close_full_screen_discover',
          title: 'Remove Discover in fullscreen',
          subtitle: 'Hide the recommended videos drawer when watching in fullscreen mode',
          icon: '<svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>'
        },
        {
          key: 'alabaster_disable_endscreen_recommendations',
          title: 'Disable endscreen recommendations',
          subtitle: 'Hide recommended video cards and overlays shown at the end of a video',
          icon: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>'
        },
        {
          key: 'alabaster_dont_use_youtube_style_recommendations_shortcut',
          title: 'Disable "V" shortcut for recommendations',
          subtitle: 'Prevent pressing the V key from opening recommended videos while in fullscreen',
          icon: '<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>',
          disabledWhen: {
            key: 'close_full_screen_discover',
            value: true,
            reason: 'Unavailable while "Remove Discover in fullscreen" is enabled'
          }
        }
      ]
    },
    {
      id: 'sec-controls',
      title: 'Gestures & Input Behavior',
      description: 'Adjust All gesture behaviors!',
      items: [
        {
          key: 'alabaster_disable_attention_span_fixer',
          title: 'Disable hold-to-2x playback speed',
          subtitle: 'Prevent holding right-click or the Space key from temporarily speeding up playback to 2x',
          icon: '<svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>'
        },
        {
          key: 'AlabasterDisableNumberKeySeeking',
          title: 'Disable seeking on the number keys',
          subtitle: 'Prevent pressing number keys (0-9) from jumping to percentage timestamps in the video',
          icon: '<svg viewBox="0 0 24 24"><path d="M12 19c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM6 1c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12-8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-6 8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>'
        }
      ]
    },
    {
      id: 'sec-captions',
      title: 'Captions & Subtitles',
      description: 'Manage subtitle settings!',
      items: [
        {
          key: 'dont_save_subtitle_state',
          title: 'Don\'t save subtitle state across videos',
          subtitle: 'Reset subtitle visibility and language selection whenever a new video loads',
          icon: '<svg viewBox="0 0 24 24"><path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7 1.62-4.33L19.12 17h-3.24z"/></svg>'
        },
        {
          key: 'alabaster_subtitle_default_use_system_language',
          title: 'Default to device display language for subtitles',
          subtitle: 'Try to select your device\'s display language first instead of the first available subtitle track, falling back to the first track if unavailable',
          icon: '<svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95c-.32-1.25-.78-2.45-1.38-3.56 1.84.63 3.37 1.91 4.33 3.56zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56-1.84-.63-3.37-1.91-4.33-3.56zm2.95-8H5.08c.96-1.66 2.49-2.93 4.33-3.56C8.81 5.55 8.35 6.75 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43 1.08 2.76 1.91-3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2 0-.68.07-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95c-.96 1.65-2.49 2.93-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"/></svg>'         }
      ]
    }
  ];

  const experimentsSection = {
    id: 'sec-experiments',
    title: 'Experiments',
    description: 'Experimental player features that may change or be removed in future updates',
    items: []
  };

  const allItems = [
    ...mainSections.flatMap(section => section.items),
    ...experimentsSection.items
  ];

  const paritySection = {
    id: 'sec-parity',
    title: 'YouTube Parity',
    description: 'Adjust player features that differ from or match the standard YouTube experience',
    items: allItems.filter(item => item.parity)
  };

  const loader = document.getElementById('loader');
  const mainView = document.getElementById('main-view');
  const searchView = document.getElementById('search-view');
  const keybindsView = document.getElementById('keybinds-view');
  const parityView = document.getElementById('parity-view');
  const experimentsView = document.getElementById('experiments-view');
  const aboutView = document.getElementById('about-view');
  const comingSoon = document.getElementById('coming-soon');
  const exportBtn = document.getElementById('export-settings-btn');
  const importBtn = document.getElementById('import-settings-btn');
  const importInput = document.getElementById('import-settings-input');
  const toastEl = document.getElementById('toast');
  const searchBox = document.getElementById('settings-search-box');
  const searchInput = document.getElementById('settings-search-input');
  const searchClearBtn = document.getElementById('settings-search-clear');
  const searchDropdown = document.getElementById('settings-search-dropdown');

  const sectionViews = new Map();
  mainSections.forEach(sec => {
    const viewEl = document.getElementById(`tab-${sec.id}`);
    if (viewEl) {
      sectionViews.set(sec.id, viewEl);
    }
  });

  let recordingAction = null;
  let toastTimer = null;
  let activeSuggestionIndex = -1;
  let currentSuggestions = [];
  let isSearchDropdownOpen = false;

  const searchIndex = [];

  mainSections.forEach(section => {
    section.items.forEach(item => {
      const optionKeywords = item.type === 'select' && Array.isArray(item.options)
        ? item.options.map(opt => `${opt.value} ${opt.label}`).join(' ')
        : '';
      searchIndex.push({
        type: 'setting',
        id: item.key,
        title: item.title,
        subtitle: item.subtitle,
        category: section.title,
        view: `tab-${section.id}`,
        icon: item.icon,
        item,
        keywords: `${item.key} ${section.title} ${item.parity ? 'youtube parity' : ''} ${optionKeywords}`
      });
    });
  });

  keybindItems.forEach(kb => {
    searchIndex.push({
      type: 'keybind',
      id: kb.action,
      title: kb.title,
      subtitle: kb.subtitle,
      category: 'Keybinds',
      view: 'keybinds',
      icon: kb.icon,
      keybind: kb,
      keywords: `keybind shortcut hotkey keyboard ${kb.action}`
    });
  });

  const navSearchTargets = [
    {
      id: 'nav-appearance',
      title: 'Appearance & Layout',
      subtitle: 'Control how the player looks n feels!',
      category: 'Section',
      view: 'tab-sec-appearance',
      icon: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>',
      keywords: 'theme ui visual design'
    },
    {
      id: 'nav-playback',
      title: 'Playback & Queue',
      subtitle: 'Configure playback of the player!',
      category: 'Section',
      view: 'tab-sec-playback',
      icon: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
      keywords: 'autoplay play queue next video countdown delay timer'
    },
    {
      id: 'nav-recommendations',
      title: 'Recommendations & Endscreen',
      subtitle: 'Manage everything about recommendations!',
      category: 'Section',
      view: 'tab-sec-recommendations',
      icon: '<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>',
      keywords: 'discover endscreen suggestions overlay'
    },
    {
      id: 'nav-controls',
      title: 'Gestures & Input Behavior',
      subtitle: 'Adjust All gesture behaviors!',
      category: 'Section',
      view: 'tab-sec-controls',
      icon: '<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>',
      keywords: 'gestures controls input mouse keyboard'
    },
    {
      id: 'nav-captions',
      title: 'Captions & Subtitles',
      subtitle: 'Manage subtitle settings!',
      category: 'Section',
      view: 'tab-sec-captions',
      icon: '<svg viewBox="0 0 24 24"><path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z"/></svg>',
      keywords: 'cc captions subtitles language'
    },
    {
      id: 'nav-keybinds',
      title: 'Keybinds',
      subtitle: 'Customize keyboard shortcuts and rebind keys',
      category: 'Section',
      view: 'keybinds',
      icon: '<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>',
      keywords: 'shortcuts hotkeys rebind reset defaults'
    },
    {
      id: 'nav-parity',
      title: 'YouTube Parity',
      subtitle: 'Adjust player features that differ from or match the standard YouTube experience',
      category: 'Section',
      view: 'parity',
      icon: '<svg viewBox="0 0 24 24"><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM9.5 16l6.5-4-6.5-4v8z"/></svg>',
      keywords: 'youtube parity dislikes description verified'
    },
    {
      id: 'nav-experiments',
      title: 'Experiments',
      subtitle: 'Experimental player features that may change or be removed in future updates',
      category: 'Section',
      view: 'experiments',
      icon: '<svg viewBox="0 0 24 24"><path d="M7 2v2h1v6.29L3.3 17.6A2.5 2.5 0 0 0 5.42 21h13.16a2.5 2.5 0 0 0 2.12-3.4L16 10.29V4h1V2H7zm3 2h4v6.84l3.82 6.01A.5.5 0 0 1 17.4 18H6.6a.5.5 0 0 1-.42-.77L10 10.84V4z"/></svg>',
      keywords: 'beta labs experimental flags'
    },
    {
      id: 'nav-about',
      title: 'About PokePlayer',
      subtitle: 'Version info, Video.js version, player ID, OS, and config JSON',
      category: 'Section',
      view: 'about',
      icon: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
      keywords: 'version about debug config json user agent license'
    },
    {
      id: 'action-export',
      type: 'action',
      title: 'Export my settings',
      subtitle: 'Download your player preferences and keybinds as a JSON file',
      category: 'Action',
      action: 'export',
      icon: '<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>',
      keywords: 'backup download json save export'
    },
    {
      id: 'action-import',
      type: 'action',
      title: 'Import settings',
      subtitle: 'Restore saved preferences and keybinds from a JSON file',
      category: 'Action',
      action: 'import',
      icon: '<svg viewBox="0 0 24 24"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></svg>',
      keywords: 'restore upload json load import'
    }
  ];

  navSearchTargets.forEach(entry => {
    searchIndex.push({
      type: entry.type || 'section',
      ...entry
    });
  });

  function getSettingBool(item) {
    const val = localStorage.getItem(item.key);
    if (item.defaultValue === true) {
      return val !== 'false';
    }
    return val === 'true';
  }

  function getSettingValue(item) {
    if (item.type === 'select') {
      const val = localStorage.getItem(item.key);
      const validValues = item.options.map(opt => String(opt.value));
      if (val !== null && validValues.includes(String(val))) {
        return String(val);
      }
      return String(item.defaultValue ?? item.options[0].value);
    }
    return getSettingBool(item);
  }

  function getSelectOptionLabel(item, value) {
    const match = item.options.find(opt => String(opt.value) === String(value));
    return match ? match.label : String(value);
  }

  function styleSelectButton(btn, isSelected) {
    btn.classList.toggle('is-selected', isSelected);
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    btn.style.borderColor = isSelected ? 'var(--accent)' : '';
    btn.style.color = isSelected ? 'var(--accent)' : '';
    btn.style.background = isSelected ? 'color-mix(in srgb, var(--accent) 16%, transparent)' : '';
    btn.style.fontWeight = isSelected ? '600' : '';
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3000);
  }

  function getSavedKeybinds() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEYBINDS_STORAGE_KEY) || '{}');
      return { ...DEFAULT_KEYBINDS, ...parsed };
    } catch {
      return { ...DEFAULT_KEYBINDS };
    }
  }

  function saveKeybinds(binds) {
    localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(binds));
    syncKeybindsUI();
    updateAboutConfig();
    refreshRecommendedSection();
  }

  function formatKeyLabel(key) {
    const labels = {
      ' ': 'Space',
      'arrowright': '→',
      'arrowleft': '←',
      'arrowup': '↑',
      'arrowdown': '↓',
      'home': 'Home',
      'end': 'End',
      'enter': 'Enter',
      'tab': 'Tab',
      'backspace': 'Backspace',
      'delete': 'Del'
    };
    if (labels[key]) return labels[key];
    if (key.length === 1 && key >= 'A' && key <= 'Z') return `Shift + ${key}`;
    return key.length === 1 ? key.toUpperCase() : key;
  }

  function syncKeybindsUI() {
    const binds = getSavedKeybinds();
    document.querySelectorAll('.keybind-btn[data-action]').forEach(btn => {
      const action = btn.dataset.action;
      if (recordingAction === action) {
        btn.textContent = 'Press a key...';
        btn.classList.add('is-recording');
      } else {
        btn.textContent = formatKeyLabel(binds[action]);
        btn.classList.remove('is-recording');
      }
    });
  }

  function getConfigSnapshot() {
    const settings = {};
    allItems.forEach(item => {
      settings[item.key] = getSettingValue(item);
    });
    return {
      settings,
      keybinds: getSavedKeybinds()
    };
  }

  function updateAboutConfig() {
    const pre = document.getElementById('about-config-pre');
    if (pre) {
      pre.textContent = JSON.stringify(getConfigSnapshot(), null, 2);
    }
  }

  function getRecommendedSettings() {
    const binds = getSavedKeybinds();
    const os = detectOS();
    const wideScreen = Math.max(window.innerWidth || 0, window.screen?.width || 0) >= 1200;
    const customBindCount = Object.keys(DEFAULT_KEYBINDS).filter(
      k => binds[k] !== DEFAULT_KEYBINDS[k]
    ).length;

    const weights = {
      theaterMode: {
        base: wideScreen ? 76 : 48,
        whenEnabled: -45,
        reason: wideScreen
          ? 'Fits wide desktop screens and reduces side clutter'
          : 'Expands the player horizontally on smaller viewports'
      },
      alabaster_disable_endscreen_recommendations: {
        base: 72,
        whenEnabled: -40,
        reason: 'Keeps video endings clean without blocking overlays'
      },
      close_full_screen_discover: {
        base: 66,
        whenEnabled: -40,
        reason: 'Prevents accidental recommendation drawers in fullscreen'
      },
      alabaster_disable_attention_span_fixer: {
        base: binds.playPause === ' ' || customBindCount > 0 ? 84 : 58,
        whenEnabled: -45,
        reason: binds.playPause === ' '
          ? 'Avoids holding Space accidentally triggering 2x speed'
          : 'Keeps input timing predictable with your shortcut setup'
      },
      AlabasterDisableNumberKeySeeking: {
        base: customBindCount >= 2 ? 78 : 54,
        whenEnabled: -42,
        reason: 'Stops number keys from jumping unexpectedly while navigating'
      },
      alabaster_subtitle_default_use_system_language: {
        base: navigator.language ? 74 : 45,
        whenEnabled: -40,
        reason: `Matches your detected locale (${navigator.language || 'system'}) automatically`
      },
      dont_save_subtitle_state: {
        base: 42,
        whenEnabled: -25,
        reason: 'Useful if you switch between different subtitle languages often'
      },
      alabaster_disable_autoplay: {
        base: os === 'macOS' || os === 'GNU/Linux' ? 56 : 44,
        whenEnabled: -30,
        reason: 'Gives manual control before playback starts on new videos'
      },
      play_next_video_v2: {
        base: 40,
        whenEnabled: -25,
        reason: 'Great for continuous queues and marathon sessions'
      },
      ambientState: {
        base: 50,
        whenEnabled: -35,
        reason: 'Adds soft edge glow that matches current frame colors'
      }
    };

    const scored = allItems
      .filter(item => weights[item.key])
      .map(item => {
        const w = weights[item.key];
        const active = getSettingBool(item);
        const score = active ? w.base + w.whenEnabled : w.base;
        return { item, score, reason: w.reason, active };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 3);
  }

  function refreshRecommendedSection() {
    const recList = document.getElementById('recommended-cards-list');
    if (!recList) return;

    const recs = getRecommendedSettings();
    recList.innerHTML = '';
    recs.forEach(({ item }) => {
      recList.appendChild(createSettingCard(item));
    });
  }

  function buildRecommendedSection() {
    const secEl = document.createElement('section');
    secEl.className = 'section';
    secEl.id = 'sec-recommended';

    const header = document.createElement('div');
    header.className = 'section-header';

    const headerText = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = 'Recommended for You';

    headerText.appendChild(h2);
    header.appendChild(headerText);

    const cardGroup = document.createElement('div');
    cardGroup.id = 'recommended-cards-list';
    cardGroup.className = 'card-group';

    secEl.appendChild(header);
    secEl.appendChild(cardGroup);
    return secEl;
  }

  exportBtn.addEventListener('click', () => {
    const payload = {
      hostname: window.location.hostname,
      'exported at': new Date().toISOString(),
      ...getConfigSnapshot()
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'poke-player-settings.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener('click', () => {
    importInput.value = '';
    importInput.click();
  });

  importInput.addEventListener('change', () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid settings file');
        }

        const currentHost = window.location.hostname;
        if (!parsed.hostname || parsed.hostname !== currentHost) {
          showToast(`Cannot import from another site. This only works on ${currentHost} instance.`);
          return;
        }

        const itemMap = new Map(allItems.map(item => [item.key, item]));
        const importedSettings = parsed.settings && typeof parsed.settings === 'object'
          ? parsed.settings
          : parsed;

        Object.entries(importedSettings).forEach(([key, value]) => {
          const item = itemMap.get(key);
          if (!item) return;

          if (item.type === 'select') {
            const validValues = item.options.map(opt => String(opt.value));
            if (validValues.includes(String(value))) {
              localStorage.setItem(key, String(value));
            }
          } else {
            localStorage.setItem(key, String(Boolean(value === true || value === 'true')));
          }
        });

        if (parsed.keybinds && typeof parsed.keybinds === 'object') {
          const cleanedBinds = { ...DEFAULT_KEYBINDS };
          Object.keys(DEFAULT_KEYBINDS).forEach(action => {
            if (typeof parsed.keybinds[action] === 'string' && parsed.keybinds[action].length > 0) {
              cleanedBinds[action] = parsed.keybinds[action];
            }
          });
          localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(cleanedBinds));
        }

        syncSettings();
        showToast('Imported settings!');
      } catch {
        showToast('Could not import settings: invalid JSON file.');
      }
    };
    reader.readAsText(file);
  });

  document.addEventListener('keydown', (e) => {
    if (recordingAction) {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;

      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        recordingAction = null;
        syncKeybindsUI();
        return;
      }

      const raw = e.key;
      const normalized = raw.length === 1
        ? (e.shiftKey ? raw : raw.toLowerCase())
        : raw.toLowerCase();

      const binds = getSavedKeybinds();
      const conflictAction = Object.keys(binds).find(
        action => action !== recordingAction && binds[action] === normalized
      );

      if (conflictAction) {
        const conflictItem = keybindItems.find(item => item.action === conflictAction);
        const conflictName = conflictItem ? conflictItem.title : conflictAction;
        showToast(`"${formatKeyLabel(normalized)}" is already bound to ${conflictName}.`);
        recordingAction = null;
        syncKeybindsUI();
        return;
      }

      binds[recordingAction] = normalized;
      recordingAction = null;
      saveKeybinds(binds);
      return;
    }

    if (
      e.key === '/' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      searchInput &&
      document.activeElement !== searchInput &&
      !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '')
    ) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  }, true);

  function setActiveTab(view) {
    const navPills = document.querySelectorAll('.nav-pill');
    navPills.forEach(p => p.classList.toggle('active', p.dataset.view === view));

    if (recordingAction) {
      recordingAction = null;
      syncKeybindsUI();
    }

    mainView.classList.toggle('view-hidden', view !== 'main');
    if (searchView) {
      searchView.classList.toggle('view-hidden', view !== 'search');
    }
    keybindsView.classList.toggle('view-hidden', view !== 'keybinds');
    parityView.classList.toggle('view-hidden', view !== 'parity');
    if (experimentsView) {
      experimentsView.classList.toggle('view-hidden', view !== 'experiments');
    }
    aboutView.classList.toggle('view-hidden', view !== 'about');
    sectionViews.forEach((el, secId) => {
      el.classList.toggle('view-hidden', view !== `tab-${secId}`);
    });
    comingSoon.classList.toggle(
      'view-hidden',
      view === 'main' ||
      view === 'search' ||
      view === 'keybinds' ||
      view === 'about' ||
      view === 'experiments' ||
      view.startsWith('tab-')
    );

    if (view === 'about') {
      updateAboutConfig();
    }
    if (view === 'main') {
      refreshRecommendedSection();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('click', (e) => {
    const pill = e.target.closest('.nav-pill');
    if (!pill || !pill.dataset.view) return;
    setActiveTab(pill.dataset.view);
  });

  function updateDependencies() {
    allItems.forEach(({ key, disabledWhen }) => {
      if (!disabledWhen) return;
      const parentItem = allItems.find(i => i.key === disabledWhen.key);
      const parentVal = parentItem
        ? getSettingValue(parentItem)
        : localStorage.getItem(disabledWhen.key) === 'true';
      const shouldDisable = parentVal === disabledWhen.value;

      document.querySelectorAll(`input[data-key="${key}"]`).forEach(toggle => {
        toggle.disabled = shouldDisable;
        const card = toggle.closest('.setting-card');
        if (card) {
          card.classList.toggle('is-disabled', shouldDisable);
        }
      });

      document.querySelectorAll(`button[data-select-key="${key}"]`).forEach(btn => {
        btn.disabled = shouldDisable;
        const card = btn.closest('.setting-card');
        if (card) {
          card.classList.toggle('is-disabled', shouldDisable);
        }
      });
    });
  }

  function syncSettings() {
    allItems.forEach(item => {
      if (item.type === 'select') {
        const currentVal = getSettingValue(item);
        document.querySelectorAll(`button[data-select-key="${item.key}"]`).forEach(btn => {
          styleSelectButton(btn, btn.dataset.value === currentVal);
        });
      } else {
        const isChecked = getSettingBool(item);
        document.querySelectorAll(`input[data-key="${item.key}"]`).forEach(toggle => {
          if (toggle.checked !== isChecked) {
            toggle.checked = isChecked;
          }
        });
      }
    });
    updateDependencies();
    syncKeybindsUI();
    updateAboutConfig();
    refreshRecommendedSection();
  }

  function createToggleCard(item) {
    const { key, title, subtitle, icon, disabledWhen, defaultValue } = item;
    const card = document.createElement('div');
    card.className = 'setting-card';

    const cardLeft = document.createElement('div');
    cardLeft.className = 'card-left';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'card-icon';
    iconWrap.innerHTML = icon;

    const info = document.createElement('div');
    info.className = 'setting-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'setting-title';
    titleSpan.textContent = title;

    const subSpan = document.createElement('span');
    subSpan.className = 'setting-subtitle';
    subSpan.textContent = subtitle;

    info.appendChild(titleSpan);
    info.appendChild(subSpan);

    if (disabledWhen) {
      const noteSpan = document.createElement('span');
      noteSpan.className = 'dependency-note';
      noteSpan.textContent = disabledWhen.reason;
      info.appendChild(noteSpan);
    }

    cardLeft.appendChild(iconWrap);
    cardLeft.appendChild(info);

    const switchLabel = document.createElement('label');
    switchLabel.className = 'switch';

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.dataset.key = key;

    const slider = document.createElement('span');
    slider.className = 'slider';

    switchLabel.appendChild(toggle);
    switchLabel.appendChild(slider);

    card.appendChild(cardLeft);
    card.appendChild(switchLabel);

    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, defaultValue === true ? 'true' : 'false');
    }

    toggle.checked = getSettingBool(item);

    toggle.addEventListener('change', () => {
      localStorage.setItem(key, String(toggle.checked));
      syncSettings();
    });

    return card;
  }

  function createSelectCard(item) {
    const { key, title, subtitle, icon, disabledWhen, options, defaultValue } = item;
    const card = document.createElement('div');
    card.className = 'setting-card';

    const cardLeft = document.createElement('div');
    cardLeft.className = 'card-left';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'card-icon';
    iconWrap.innerHTML = icon;

    const info = document.createElement('div');
    info.className = 'setting-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'setting-title';
    titleSpan.textContent = title;

    const subSpan = document.createElement('span');
    subSpan.className = 'setting-subtitle';
    subSpan.textContent = subtitle;

    info.appendChild(titleSpan);
    info.appendChild(subSpan);

    if (disabledWhen) {
      const noteSpan = document.createElement('span');
      noteSpan.className = 'dependency-note';
      noteSpan.textContent = disabledWhen.reason;
      info.appendChild(noteSpan);
    }

    cardLeft.appendChild(iconWrap);
    cardLeft.appendChild(info);

    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, String(defaultValue ?? options[0].value));
    }

    const currentVal = getSettingValue(item);

    const optionGroup = document.createElement('div');
    optionGroup.className = 'setting-select-group';
    optionGroup.dataset.key = key;
    optionGroup.setAttribute('role', 'group');
    optionGroup.setAttribute('aria-label', title);
    Object.assign(optionGroup.style, {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '6px',
      justifyContent: 'flex-end',
      flexShrink: '0'
    });

    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'keybind-btn';
      btn.dataset.selectKey = key;
      btn.dataset.value = String(opt.value);
      btn.textContent = opt.label;
      btn.style.minWidth = '42px';
      styleSelectButton(btn, String(opt.value) === currentVal);

      btn.addEventListener('click', () => {
        localStorage.setItem(key, String(opt.value));
        syncSettings();
      });

      optionGroup.appendChild(btn);
    });

    card.appendChild(cardLeft);
    card.appendChild(optionGroup);
    return card;
  }

  function createSettingCard(item) {
    if (item.type === 'select') {
      return createSelectCard(item);
    }
    return createToggleCard(item);
  }

  function createKeybindCard({ action, title, subtitle, icon }) {
    const card = document.createElement('div');
    card.className = 'setting-card';

    const cardLeft = document.createElement('div');
    cardLeft.className = 'card-left';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'card-icon';
    iconWrap.innerHTML = icon;

    const info = document.createElement('div');
    info.className = 'setting-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'setting-title';
    titleSpan.textContent = title;

    const subSpan = document.createElement('span');
    subSpan.className = 'setting-subtitle';
    subSpan.textContent = subtitle;

    info.appendChild(titleSpan);
    info.appendChild(subSpan);

    cardLeft.appendChild(iconWrap);
    cardLeft.appendChild(info);

    const keyBtn = document.createElement('button');
    keyBtn.type = 'button';
    keyBtn.className = 'keybind-btn';
    keyBtn.dataset.action = action;
    keyBtn.addEventListener('click', () => {
      recordingAction = recordingAction === action ? null : action;
      syncKeybindsUI();
    });

    card.appendChild(cardLeft);
    card.appendChild(keyBtn);
    return card;
  }

  function buildSection(section) {
    const secEl = document.createElement('section');
    secEl.className = 'section';
    secEl.id = section.id;

    const header = document.createElement('div');
    header.className = 'section-header';

    const headerText = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = section.title;

    const desc = document.createElement('p');
    desc.className = 'section-desc';
    desc.textContent = section.description;

    headerText.appendChild(h2);
    headerText.appendChild(desc);
    header.appendChild(headerText);

    secEl.appendChild(header);

    if (section.id === 'sec-experiments' && section.items.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'section-desc';
      emptyMsg.textContent = 'there are no current experiments, check later cutie!';
      secEl.appendChild(emptyMsg);
      return secEl;
    }

    const cardGroup = document.createElement('div');
    cardGroup.className = 'card-group';

    section.items.forEach(item => {
      cardGroup.appendChild(createSettingCard(item));
    });

    secEl.appendChild(cardGroup);
    return secEl;
  }

  function buildKeybindsSection() {
    const secEl = document.createElement('section');
    secEl.className = 'section';
    secEl.id = 'sec-keybinds';

    const header = document.createElement('div');
    header.className = 'section-header';

    const headerText = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = 'Keybinds';

    const desc = document.createElement('p');
    desc.className = 'section-desc';
    desc.textContent = 'Click any shortcut and press a new key to rebind it (Esc to cancel)';

    headerText.appendChild(h2);
    headerText.appendChild(desc);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'reset-btn';
    resetBtn.textContent = 'Reset to defaults';
    resetBtn.addEventListener('click', () => {
      recordingAction = null;
      localStorage.removeItem(KEYBINDS_STORAGE_KEY);
      syncKeybindsUI();
      updateAboutConfig();
      refreshRecommendedSection();
    });

    header.appendChild(headerText);
    header.appendChild(resetBtn);

    const togglesGroup = document.createElement('div');
    togglesGroup.className = 'card-group';

    [
      'alabaster_dont_use_youtube_style_recommendations_shortcut',
      'alabaster_disable_attention_span_fixer',
      'AlabasterDisableNumberKeySeeking',
      'alabaster_disable_keyboard_hints'
    ].forEach(key => {
      const item = allItems.find(i => i.key === key);
      if (item) {
        togglesGroup.appendChild(createSettingCard(item));
      }
    });

    const keybindsGroup = document.createElement('div');
    keybindsGroup.className = 'card-group';

    keybindItems.forEach(kb => {
      keybindsGroup.appendChild(createKeybindCard(kb));
    });

    secEl.appendChild(header);
    secEl.appendChild(togglesGroup);
    secEl.appendChild(keybindsGroup);
    return secEl;
  }

  function buildAboutSection() {
    const secEl = document.createElement('section');
    secEl.className = 'section';
    secEl.id = 'sec-about';

    const header = document.createElement('div');
    header.className = 'section-header';

    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = 'About PokePlayer';

    header.appendChild(h2);

    const version = getAlabasterVersion() || 'Unknown';
    const userId = localStorage.getItem('UserID');

    const infoRows = [
      { label: 'AlabasterVersion', value: version },
      { label: 'Video.js Version', value: 'Loading...', id: 'about-vjs-version' },
      { label: 'YouTube Player ID', value: 'Loading...', id: 'about-yt-player-id' },
      { label: 'Hostname', value: window.location.hostname || 'localhost' },
      { label: 'OS', value: detectOS() },
      { label: 'User Agent', value: navigator.userAgent || 'Unknown' }
    ];

    if (userId) {
      infoRows.splice(4, 0, { label: 'User ID', value: userId });
    }

    const infoGroup = document.createElement('div');
    infoGroup.className = 'card-group';

    infoRows.forEach(({ label, value, id }) => {
      const card = document.createElement('div');
      card.className = 'setting-card';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'setting-title';
      titleSpan.textContent = label;

      const valSpan = document.createElement('span');
      valSpan.className = 'about-value';
      if (id) valSpan.id = id;
      valSpan.textContent = value;

      card.appendChild(titleSpan);
      card.appendChild(valSpan);
      infoGroup.appendChild(card);
    });

    fetch('/static/vjs.min.js')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch vjs.min.js');
        return res.text();
      })
      .then(text => {
        const valEl = document.getElementById('about-vjs-version');
        if (!valEl) return;
        const head = text.slice(0, 2000);
        const match = head.match(/function\(\)\{var\s+\w+="(\d+\.\d+\.\d+[^"]*)"/) ||
          head.match(/var\s+\w+="(\d+\.\d+\.\d+[^"]*)"/);
        valEl.textContent = match ? match[1] : 'Unknown';
      })
      .catch(() => {
        const valEl = document.getElementById('about-vjs-version');
        if (valEl) valEl.textContent = 'Unknown';
      });

    fetch('/api/latestplayer')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch player ID');
        return res.json();
      })
      .then(data => {
        const valEl = document.getElementById('about-yt-player-id');
        if (!valEl) return;
        const playerID = data && data.playerID ? String(data.playerID).trim() : '';
        if (!playerID) {
          valEl.textContent = 'Unknown';
          return;
        }
        const link = document.createElement('a');
        link.href = `/s/player/${encodeURIComponent(playerID)}/player_ias.vflset/en_US/base.js`;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = playerID;
        link.style.color = 'var(--accent)';
        link.style.textDecoration = 'none';
        link.addEventListener('mouseenter', () => { link.style.textDecoration = 'underline'; });
        link.addEventListener('mouseleave', () => { link.style.textDecoration = 'none'; });
        valEl.textContent = '';
        valEl.appendChild(link);
      })
      .catch(() => {
        const valEl = document.getElementById('about-yt-player-id');
        if (valEl) valEl.textContent = 'Unknown';
      });

    const configGroup = document.createElement('div');
    configGroup.className = 'card-group';

    const configCard = document.createElement('div');
    configCard.className = 'setting-card about-card-column';

    const configTitle = document.createElement('span');
    configTitle.className = 'setting-title';
    configTitle.textContent = 'Config Settings';

    const configPre = document.createElement('pre');
    configPre.id = 'about-config-pre';
    configPre.className = 'about-config-pre';
    configPre.textContent = JSON.stringify(getConfigSnapshot(), null, 2);

    configCard.appendChild(configTitle);
    configCard.appendChild(configPre);
    configGroup.appendChild(configCard);

    const currentYear = new Date().getFullYear();
    const legalBox = document.createElement('div');
    legalBox.className = 'about-legal';
    legalBox.innerHTML =
      `<img src="/css/logo-poke.svg?v=5" alt="Poke" class="about-legal-logo">` +
      `<p>PokePlayer Copyleft 2024-${currentYear} Poke Project, proudly not vibecoded!!!! :3 Licensed under GPL 3-or-later!  <a href="https://codeberg.org/ashleyirispuppy/poke/src/branch/main/css/base-player.js" target="_blank" rel="noopener">View PokePlayer source code</a>.</p>` +
      `<p>Uses <a href="https://videojs.com/" target="_blank" rel="noopener">Video.js</a> (licensed under Apache 2.0; <a href="/static/vjs.min.js" target="_blank" rel="noopener">view hosted file here :D</a> or view <a href="https://unpkg.com/video.js@8.23.4/dist/video.js" target="_blank" rel="noopener">the source code here :D</a>) and <a href="https://codeberg.org/ashleyirispuppy/poke-companion-sturdy" target="_blank" rel="noopener">Poke Companion</a> for video playback!!</p>` +
      `<p>Poke YouTube front-end is not affiliated with Google LLC. YouTube and YouTube Music are trademarks of Google LLC. Poke is a front-end for YouTube.</p>`;

    secEl.appendChild(header);
    secEl.appendChild(infoGroup);
    secEl.appendChild(configGroup);
    secEl.appendChild(legalBox);
    return secEl;
  }

  function getSearchMatches(rawQuery) {
    const query = rawQuery.trim().toLowerCase();
    if (!query) {
      const recEntries = getRecommendedSettings()
        .map(({ item }) => searchIndex.find(entry => entry.type === 'setting' && entry.id === item.key))
        .filter(Boolean);
      const fallbackExtras = [
        searchIndex.find(entry => entry.id === 'nav-keybinds'),
        searchIndex.find(entry => entry.id === 'nav-parity')
      ].filter(Boolean);
      return [...recEntries, ...fallbackExtras].slice(0, 5);
    }

    const tokens = query.split(/\s+/).filter(Boolean);
    const binds = getSavedKeybinds();

    const scored = [];
    searchIndex.forEach(entry => {
      const titleLower = entry.title.toLowerCase();
      const subtitleLower = (entry.subtitle || '').toLowerCase();
      const categoryLower = (entry.category || '').toLowerCase();
      const keywordsLower = (entry.keywords || '').toLowerCase();
      const keyLabel = entry.type === 'keybind' ? formatKeyLabel(binds[entry.id]).toLowerCase() : '';
      const haystack = `${titleLower} ${subtitleLower} ${categoryLower} ${keywordsLower} ${keyLabel}`;

      if (!tokens.every(token => haystack.includes(token))) {
        return;
      }

      let score = 0;
      if (titleLower === query) score += 140;
      else if (titleLower.startsWith(query)) score += 95;
      else if (titleLower.includes(query)) score += 65;

      if (categoryLower === query) score += 50;
      else if (categoryLower.includes(query)) score += 30;

      if (subtitleLower.includes(query)) score += 25;
      if (keywordsLower.includes(query)) score += 20;
      if (keyLabel && keyLabel === query) score += 85;
      else if (keyLabel && keyLabel.includes(query)) score += 35;

      tokens.forEach(token => {
        if (titleLower.startsWith(token)) score += 18;
        else if (titleLower.includes(token)) score += 12;
        if (subtitleLower.includes(token)) score += 5;
      });

      if (entry.type === 'setting' || entry.type === 'keybind') {
        score += 8;
      }

      scored.push({ entry, score });
    });

    scored.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
    return scored.map(s => s.entry);
  }

  function appendHighlightedText(parentEl, text, rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      parentEl.textContent = text;
      return;
    }

    const tokens = query
      .split(/\s+/)
      .filter(Boolean)
      .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (tokens.length === 0) {
      parentEl.textContent = text;
      return;
    }

    const regex = new RegExp(`(${tokens.join('|')})`, 'gi');
    const parts = text.split(regex);
    parts.forEach(part => {
      if (!part) return;
      if (regex.test(part)) {
        const mark = document.createElement('mark');
        mark.className = 'm3-search-highlight';
        mark.textContent = part;
        parentEl.appendChild(mark);
      } else {
        parentEl.appendChild(document.createTextNode(part));
      }
      regex.lastIndex = 0;
    });
  }

  function flashCard(card) {
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('search-flash');
    void card.offsetWidth;
    card.classList.add('search-flash');
    setTimeout(() => {
      card.classList.remove('search-flash');
    }, 1500);
  }

  function openSearchResultsView(rawQuery) {
    if (!searchView) return;
    const query = rawQuery.trim();
    if (!query) return;

    const matches = getSearchMatches(query);
    const settingMatches = matches.filter(m => m.type === 'setting');
    const keybindMatches = matches.filter(m => m.type === 'keybind');
    const otherMatches = matches.filter(m => m.type === 'section' || m.type === 'action');

    searchView.innerHTML = '';

    const secEl = document.createElement('section');
    secEl.className = 'section';
    secEl.id = 'sec-search-results';

    const header = document.createElement('div');
    header.className = 'section-header';

    const headerText = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = 'Search results';

    const totalCount = matches.length;
    const desc = document.createElement('p');
    desc.className = 'section-desc';
    desc.textContent = totalCount === 0
      ? `No settings matched "${query}"`
      : `Showing ${totalCount} ${totalCount === 1 ? 'result' : 'results'} for "${query}"`;

    headerText.appendChild(h2);
    headerText.appendChild(desc);

    const clearViewBtn = document.createElement('button');
    clearViewBtn.type = 'button';
    clearViewBtn.className = 'reset-btn';
    clearViewBtn.textContent = 'Clear search';
    clearViewBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      updateSearchClearState();
      closeSearchDropdown();
      setActiveTab('main');
    });

    header.appendChild(headerText);
    header.appendChild(clearViewBtn);
    secEl.appendChild(header);

    if (settingMatches.length > 0) {
      const group = document.createElement('div');
      group.className = 'card-group';
      settingMatches.forEach(({ item }) => {
        group.appendChild(createSettingCard(item));
      });
      secEl.appendChild(group);
    }

    if (keybindMatches.length > 0) {
      const group = document.createElement('div');
      group.className = 'card-group';
      keybindMatches.forEach(({ keybind }) => {
        group.appendChild(createKeybindCard(keybind));
      });
      secEl.appendChild(group);
    }

    if (otherMatches.length > 0) {
      const group = document.createElement('div');
      group.className = 'card-group';
      otherMatches.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'setting-card setting-card-clickable';

        const cardLeft = document.createElement('div');
        cardLeft.className = 'card-left';

        const iconWrap = document.createElement('div');
        iconWrap.className = 'card-icon';
        iconWrap.innerHTML = entry.icon;

        const info = document.createElement('div');
        info.className = 'setting-info';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'setting-title';
        titleSpan.textContent = entry.title;

        const subSpan = document.createElement('span');
        subSpan.className = 'setting-subtitle';
        subSpan.textContent = entry.subtitle;

        info.appendChild(titleSpan);
        info.appendChild(subSpan);
        cardLeft.appendChild(iconWrap);
        cardLeft.appendChild(info);

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'reset-btn';
        openBtn.textContent = entry.type === 'action' ? 'Run' : 'Open';

        card.appendChild(cardLeft);
        card.appendChild(openBtn);
        card.addEventListener('click', () => selectSearchEntry(entry));
        group.appendChild(card);
      });
      secEl.appendChild(group);
    }

    searchView.appendChild(secEl);
    updateDependencies();
    syncKeybindsUI();
    closeSearchDropdown();
    setActiveTab('search');
  }

  function selectSearchEntry(entry) {
    closeSearchDropdown();
    if (searchInput) {
      searchInput.blur();
    }

    if (entry.type === 'action') {
      if (entry.action === 'export') exportBtn.click();
      if (entry.action === 'import') importBtn.click();
      return;
    }

    setActiveTab(entry.view);

    requestAnimationFrame(() => {
      let targetViewEl = null;
      if (entry.view === 'keybinds') targetViewEl = keybindsView;
      else if (entry.view === 'parity') targetViewEl = parityView;
      else if (entry.view === 'experiments') targetViewEl = experimentsView;
      else if (entry.view === 'about') targetViewEl = aboutView;
      else if (entry.view.startsWith('tab-')) {
        targetViewEl = sectionViews.get(entry.view.slice(4));
      }

      if (!targetViewEl) return;

      if (entry.type === 'setting') {
        const control = targetViewEl.querySelector(`[data-key="${entry.id}"]`);
        flashCard(control ? control.closest('.setting-card') : null);
      } else if (entry.type === 'keybind') {
        const btn = targetViewEl.querySelector(`.keybind-btn[data-action="${entry.id}"]`);
        flashCard(btn ? btn.closest('.setting-card') : null);
      }
    });
  }

  function updateSearchClearState() {
    if (!searchInput || !searchClearBtn) return;
    searchClearBtn.hidden = searchInput.value.length === 0;
  }

  function closeSearchDropdown() {
    if (!searchDropdown || !searchInput || !searchBox) return;
    isSearchDropdownOpen = false;
    activeSuggestionIndex = -1;
    searchDropdown.hidden = true;
    searchBox.classList.remove('is-open');
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
  }

  function updateActiveSuggestionUI() {
    if (!searchDropdown || !searchInput) return;
    const optionEls = searchDropdown.querySelectorAll('.m3-search-item');
    optionEls.forEach((el, idx) => {
      const active = idx === activeSuggestionIndex;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        searchInput.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      }
    });
    if (activeSuggestionIndex < 0) {
      searchInput.removeAttribute('aria-activedescendant');
    }
  }

  function renderSearchDropdown() {
    if (!searchDropdown || !searchInput || !searchBox) return;
    const rawQuery = searchInput.value;
    const trimmed = rawQuery.trim();
    const allMatches = getSearchMatches(rawQuery);
    const visibleMatches = allMatches.slice(0, 6);
    const binds = getSavedKeybinds();

    currentSuggestions = visibleMatches;
    activeSuggestionIndex = -1;
    searchDropdown.innerHTML = '';

    const label = document.createElement('div');
    label.className = 'm3-search-dropdown-label';
    label.textContent = trimmed ? 'Matching settings' : 'Suggestions';
    searchDropdown.appendChild(label);

    if (visibleMatches.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'm3-search-empty';
      empty.textContent = `No settings match "${trimmed}"`;
      searchDropdown.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'm3-search-list';

      visibleMatches.forEach((entry, idx) => {
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'm3-search-item';
        itemBtn.id = `m3-search-option-${idx}`;
        itemBtn.setAttribute('role', 'option');
        itemBtn.setAttribute('aria-selected', 'false');

        const iconWrap = document.createElement('span');
        iconWrap.className = 'm3-search-item-icon';
        iconWrap.innerHTML = entry.icon;

        const textWrap = document.createElement('span');
        textWrap.className = 'm3-search-item-text';

        const titleEl = document.createElement('span');
        titleEl.className = 'm3-search-item-title';
        appendHighlightedText(titleEl, entry.title, rawQuery);

        const metaEl = document.createElement('span');
        metaEl.className = 'm3-search-item-meta';
        metaEl.textContent = entry.category;

        textWrap.appendChild(titleEl);
        textWrap.appendChild(metaEl);

        itemBtn.appendChild(iconWrap);
        itemBtn.appendChild(textWrap);

        if (entry.type === 'keybind') {
          const badge = document.createElement('span');
          badge.className = 'm3-search-badge';
          badge.textContent = formatKeyLabel(binds[entry.id]);
          itemBtn.appendChild(badge);
        } else if (entry.type === 'setting') {
          if (entry.item.type === 'select') {
            const val = getSettingValue(entry.item);
            const badge = document.createElement('span');
            badge.className = 'm3-search-badge is-on';
            badge.textContent = getSelectOptionLabel(entry.item, val);
            itemBtn.appendChild(badge);
          } else {
            const isOn = getSettingBool(entry.item);
            const badge = document.createElement('span');
            badge.className = `m3-search-badge ${isOn ? 'is-on' : ''}`;
            badge.textContent = isOn ? 'On' : 'Off';
            itemBtn.appendChild(badge);
          }
        }

        itemBtn.addEventListener('mouseenter', () => {
          activeSuggestionIndex = idx;
          updateActiveSuggestionUI();
        });

        itemBtn.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });

        itemBtn.addEventListener('click', () => {
          selectSearchEntry(entry);
        });

        list.appendChild(itemBtn);
      });

      searchDropdown.appendChild(list);

      if (trimmed) {
        const footerBtn = document.createElement('button');
        footerBtn.type = 'button';
        footerBtn.className = 'm3-search-footer-btn';
        footerBtn.textContent = `View all ${allMatches.length} ${allMatches.length === 1 ? 'result' : 'results'} for "${trimmed}"`;
        footerBtn.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        footerBtn.addEventListener('click', () => {
          openSearchResultsView(trimmed);
        });
        searchDropdown.appendChild(footerBtn);
      }
    }

    isSearchDropdownOpen = true;
    searchDropdown.hidden = false;
    searchBox.classList.add('is-open');
    searchInput.setAttribute('aria-expanded', 'true');
  }

  function initSearchBar() {
    if (!searchInput || !searchClearBtn || !searchDropdown || !searchBox) return;

    searchInput.addEventListener('focus', () => {
      if (recordingAction) {
        recordingAction = null;
        syncKeybindsUI();
      }
      renderSearchDropdown();
    });

    searchInput.addEventListener('input', () => {
      updateSearchClearState();
      renderSearchDropdown();
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isSearchDropdownOpen) {
          renderSearchDropdown();
        }
        if (currentSuggestions.length > 0) {
          activeSuggestionIndex = (activeSuggestionIndex + 1) % currentSuggestions.length;
          updateActiveSuggestionUI();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isSearchDropdownOpen) {
          renderSearchDropdown();
        }
        if (currentSuggestions.length > 0) {
          activeSuggestionIndex = activeSuggestionIndex <= 0
            ? currentSuggestions.length - 1
            : activeSuggestionIndex - 1;
          updateActiveSuggestionUI();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && currentSuggestions[activeSuggestionIndex]) {
          selectSearchEntry(currentSuggestions[activeSuggestionIndex]);
        } else if (searchInput.value.trim()) {
          openSearchResultsView(searchInput.value);
        }
      } else if (e.key === 'Escape') {
        if (isSearchDropdownOpen) {
          e.preventDefault();
          closeSearchDropdown();
        } else if (searchInput.value) {
          searchInput.value = '';
          updateSearchClearState();
        }
      }
    });

    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      updateSearchClearState();
      searchInput.focus();
      renderSearchDropdown();
    });

    document.addEventListener('click', (e) => {
      if (isSearchDropdownOpen && !searchBox.contains(e.target)) {
        closeSearchDropdown();
      }
    });
  }

  setTimeout(() => {
    loader.style.display = 'none';

    mainView.appendChild(buildRecommendedSection());

    mainSections.forEach(section => {
      const targetView = sectionViews.get(section.id);
      if (targetView) {
        targetView.appendChild(buildSection(section));
      } else {
        mainView.appendChild(buildSection(section));
      }
    });

    keybindsView.appendChild(buildKeybindsSection());
    parityView.appendChild(buildSection(paritySection));
    if (experimentsView) {
      experimentsView.appendChild(buildSection(experimentsSection));
    }
    aboutView.appendChild(buildAboutSection());

    initSearchBar();
    refreshRecommendedSection();
    updateDependencies();
    syncKeybindsUI();

    window.addEventListener('storage', syncSettings);
    window.addEventListener('focus', syncSettings);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncSettings();
    });
    setInterval(syncSettings, 2000);
  }, 400);
}

if (isMobileDevice()) {
  document.body.classList.add('is-mobile');
} else if (!getAlabasterVersion()) {
  const layoutEl = document.querySelector('.layout');
  if (layoutEl) layoutEl.style.display = 'none';

  const lockNotice = document.createElement('div');
  lockNotice.setAttribute('role', 'status');
  Object.assign(lockNotice.style, {
    display: 'flex',
    flex: '1',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '32px 24px',
    color: 'var(--text-secondary)',
    fontSize: '16px',
    lineHeight: '1.5'
  });
  lockNotice.textContent = 'you must watch a video before configuring the player';
  document.body.appendChild(lockNotice);

  let versionCheckInterval = 0;
  const checkVersionUnlock = () => {
    if (getAlabasterVersion()) {
      clearInterval(versionCheckInterval);
      window.removeEventListener('storage', checkVersionUnlock);
      lockNotice.remove();
      if (layoutEl) layoutEl.style.display = '';
      initSettingsApp();
    }
  };

  window.addEventListener('storage', checkVersionUnlock);
  versionCheckInterval = setInterval(checkVersionUnlock, 10000);
} else {
  initSettingsApp();
}