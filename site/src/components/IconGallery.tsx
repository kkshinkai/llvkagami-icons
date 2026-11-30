import * as React from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { Popover } from '@base-ui/react/popover';
import { Slider } from '@base-ui/react/slider';
import { Toast } from '@base-ui/react/toast';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Tooltip } from '@base-ui/react/tooltip';

export interface CatalogIcon {
  readonly name: string;
  readonly componentName: string;
  readonly status: 'stable' | 'experimental';
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly description: string;
  readonly svgSource: string;
  readonly innerSvg: string;
}

type StatusFilter = 'stable' | 'experimental' | 'all';

interface IconGalleryProps {
  icons: readonly CatalogIcon[];
  homeHref: string;
  usageHref: string;
}

const themeStorageKey = 'llvkagami-icons-theme';

/** Fine 2px steps across the common 16-32px UI range, 4px steps up to 48px so tiles never overflow. */
const SIZE_STOPS = [16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48] as const;
const DEFAULT_SIZE_INDEX = SIZE_STOPS.indexOf(24);
const DEFAULT_STROKE_WIDTH = 1.5;
const DEFAULT_STATUS: StatusFilter = 'stable';

function applyDarkTheme(dark: boolean): void {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.classList.toggle('dark', dark);
  void root.offsetHeight;
  root.classList.remove('theme-switching');
}

function useIsMobile(breakpoint = 640): boolean {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

function ToastViewportList() {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport className="toast-viewport">
        {toasts.map(toast => (
          <Toast.Root key={toast.id} toast={toast} className="toast-root">
            <Toast.Content className="toast-content">
              <Toast.Title className="toast-title" />
              {toast.description && <Toast.Description className="toast-description" />}
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

function IconGalleryInner({ icons, homeHref, usageHref }: IconGalleryProps) {
  const toastManager = Toast.useToastManager();
  const isMobile = useIsMobile(640);
  const searchRef = React.useRef<HTMLInputElement>(null);

  const [status, setStatus] = React.useState<StatusFilter>(DEFAULT_STATUS);
  const [sizeIndex, setSizeIndex] = React.useState<number>(DEFAULT_SIZE_INDEX);
  const [strokeWidth, setStrokeWidth] = React.useState<number>(DEFAULT_STROKE_WIDTH);
  const [query, setQuery] = React.useState('');
  const [selectedName, setSelectedName] = React.useState<string | null>(null);
  const [lastIcon, setLastIcon] = React.useState<CatalogIcon | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  const previewSize = SIZE_STOPS[sizeIndex] ?? 24;
  const hasCustomSettings =
    status !== DEFAULT_STATUS ||
    sizeIndex !== DEFAULT_SIZE_INDEX ||
    strokeWidth !== DEFAULT_STROKE_WIDTH;

  const byName = React.useMemo(() => new Map(icons.map(icon => [icon.name, icon])), [icons]);
  const stableCount = React.useMemo(
    () => icons.filter(icon => icon.status === 'stable').length,
    [icons],
  );
  const experimentalCount = icons.length - stableCount;

  // Hydrate URL query state on mount and wire OS color-scheme listener
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramStatus = params.get('status');
    if (paramStatus === 'stable' || paramStatus === 'experimental' || paramStatus === 'all') {
      setStatus(paramStatus);
    }
    const paramQuery = params.get('q');
    if (paramQuery) {
      setQuery(paramQuery);
    }
    const paramIcon = params.get('icon');
    if (paramIcon && byName.has(paramIcon)) {
      const found = byName.get(paramIcon)!;
      setSelectedName(paramIcon);
      setLastIcon(found);
      // Ensure a deep-linked experimental icon is visible if no explicit status was provided
      if (!paramStatus && found.status === 'experimental') {
        setStatus('all');
      }
    }
    setHydrated(true);

    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const onSchemeChange = (event: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem(themeStorageKey);
        if (!saved) {
          applyDarkTheme(event.matches);
        } else if ((saved === 'dark') === event.matches) {
          localStorage.removeItem(themeStorageKey);
        }
      } catch {
        applyDarkTheme(event.matches);
      }
    };
    colorScheme.addEventListener('change', onSchemeChange);
    return () => colorScheme.removeEventListener('change', onSchemeChange);
  }, [byName]);

  // Sync filters and selected icon back to URL
  React.useEffect(() => {
    if (!hydrated) return;
    const next = new URLSearchParams();
    if (status !== DEFAULT_STATUS) next.set('status', status);
    if (query.trim()) next.set('q', query.trim());
    if (selectedName) next.set('icon', selectedName);
    const search = next.toString();
    const target = search ? `${window.location.pathname}?${search}` : window.location.pathname;
    window.history.replaceState(null, '', target);
  }, [hydrated, status, query, selectedName]);

  // Global keyboard shortcuts: `/` or Cmd/Ctrl+K focuses search
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (
        (event.key === '/' ||
          ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) &&
        !inField
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredIcons = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return icons.filter(icon => {
      if (status !== 'all' && icon.status !== status) return false;
      if (!normalized) return true;
      const haystack = [
        icon.name,
        icon.componentName,
        icon.description,
        ...icon.categories,
        ...icon.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [icons, status, query]);

  const activeIcon = selectedName ? (byName.get(selectedName) ?? lastIcon) : lastIcon;
  const drawerOpen = Boolean(selectedName);

  const searchPlaceholder =
    status === 'stable'
      ? `Search ${stableCount} icons…`
      : status === 'experimental'
        ? `Search ${experimentalCount} experimental icons…`
        : `Search ${icons.length} icons…`;

  const previewStyle = React.useMemo(
    () =>
      ({
        '--preview-size': `${previewSize}px`,
        '--preview-stroke': String(strokeWidth),
      }) as React.CSSProperties,
    [previewSize, strokeWidth],
  );

  const handleResetSettings = () => {
    setStatus(DEFAULT_STATUS);
    setSizeIndex(DEFAULT_SIZE_INDEX);
    setStrokeWidth(DEFAULT_STROKE_WIDTH);
  };

  const handleToggleTheme = () => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const nextDark = !document.documentElement.classList.contains('dark');
    applyDarkTheme(nextDark);
    try {
      if (nextDark === colorScheme.matches) localStorage.removeItem(themeStorageKey);
      else localStorage.setItem(themeStorageKey, nextDark ? 'dark' : 'light');
    } catch {}
  };

  const handleSelectIcon = (icon: CatalogIcon) => {
    if (selectedName === icon.name) {
      setSelectedName(null);
      return;
    }
    setLastIcon(icon);
    setSelectedName(icon.name);
  };

  const handleCopy = async (label: string, text: string, detail: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toastManager.add({
        title: label,
        description: detail,
        timeout: 2200,
      });
    } catch {
      toastManager.add({
        title: 'Copy failed',
        description: 'Clipboard permission denied.',
        timeout: 2600,
      });
    }
  };

  return (
    <Tooltip.Provider delay={320} closeDelay={0}>
      <div className="site-sticky-top">
        <header className="site-header">
          <div className="site-header-inner">
            <h1 className="site-brand">
              <a href={homeHref}>Llvkagami Icons</a>
            </h1>
            <nav className="site-nav" aria-label="Main navigation">
              <a href={homeHref} aria-current="page">
                Icons
              </a>
              <a href={usageHref}>Usage</a>
              <a href="https://github.com/kkshinkai/llvkagami-icons">Code</a>
              <button
                type="button"
                className="theme-toggle"
                aria-label="Toggle color theme"
                title="Toggle color theme"
                onClick={handleToggleTheme}
              >
                <svg
                  className="theme-icon-light"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
                <svg
                  className="theme-icon-dark"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              </button>
            </nav>
          </div>
        </header>

        <div className="search-bar-outer">
          <div className="search-bar" role="search" aria-label="Search icons">
            <div className="search-field">
              <svg
                className="search-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m21 21-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </svg>
              <input
                ref={searchRef}
                id="icon-search"
                className="search-input"
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                autoComplete="off"
                aria-label="Search icons"
              />
              <span className="search-kbd" aria-hidden="true">
                /
              </span>
            </div>

            <Popover.Root>
              <Popover.Trigger
                className="settings-trigger"
                aria-label="Display settings"
                title="Display settings"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 5H3" />
                  <path d="M12 19H3" />
                  <path d="M14 3v4" />
                  <path d="M16 17v4" />
                  <path d="M21 12h-9" />
                  <path d="M21 19h-5" />
                  <path d="M21 5h-7" />
                  <path d="M8 10v4" />
                  <path d="M8 12H3" />
                </svg>
                {hasCustomSettings && <span className="settings-dot" aria-hidden="true" />}
              </Popover.Trigger>

              <Popover.Portal>
                <Popover.Positioner
                  align="end"
                  side="bottom"
                  sideOffset={8}
                  collisionPadding={16}
                  className="popover-positioner"
                >
                  <Popover.Popup className="popover-popup">
                    <div className="popover-head">
                      <Popover.Title className="popover-title">Display</Popover.Title>
                      <button
                        type="button"
                        className="popover-reset"
                        disabled={!hasCustomSettings}
                        onClick={handleResetSettings}
                      >
                        Reset
                      </button>
                    </div>

                    <div className="popover-group">
                      <span className="popover-label">Status</span>
                      <ToggleGroup
                        className="popover-status-group"
                        aria-label="Status filter"
                        value={[status]}
                        onValueChange={nextValues => {
                          const next = nextValues[0];
                          if (next === 'stable' || next === 'experimental' || next === 'all') {
                            setStatus(next);
                          }
                        }}
                      >
                        <Toggle value="stable" className="popover-status-btn">
                          Stable <span className="status-count">{stableCount}</span>
                        </Toggle>
                        <Toggle value="experimental" className="popover-status-btn">
                          Experimental <span className="status-count">{experimentalCount}</span>
                        </Toggle>
                        <Toggle value="all" className="popover-status-btn">
                          All <span className="status-count">{icons.length}</span>
                        </Toggle>
                      </ToggleGroup>
                    </div>

                    <div className="popover-group">
                      <div className="popover-label-row">
                        <span className="popover-label" id="slider-size-label">
                          Size
                        </span>
                        <span className="popover-value">{previewSize}px</span>
                      </div>
                      <Slider.Root
                        className="slider-root"
                        value={sizeIndex}
                        min={0}
                        max={SIZE_STOPS.length - 1}
                        step={1}
                        aria-labelledby="slider-size-label"
                        onValueChange={next => {
                          const val = Array.isArray(next) ? next[0] : next;
                          if (typeof val === 'number') setSizeIndex(val);
                        }}
                      >
                        <Slider.Control className="slider-control">
                          <Slider.Track className="slider-track">
                            <Slider.Indicator className="slider-indicator" />
                            <Slider.Thumb
                              className="slider-thumb"
                              aria-valuetext={`${previewSize}px`}
                            />
                          </Slider.Track>
                        </Slider.Control>
                      </Slider.Root>
                    </div>

                    <div className="popover-group">
                      <div className="popover-label-row">
                        <span className="popover-label" id="slider-stroke-label">
                          Stroke width
                        </span>
                        <span className="popover-value">{strokeWidth}px</span>
                      </div>
                      <Slider.Root
                        className="slider-root"
                        value={strokeWidth}
                        min={0.5}
                        max={3}
                        step={0.5}
                        aria-labelledby="slider-stroke-label"
                        onValueChange={next => {
                          const val = Array.isArray(next) ? next[0] : next;
                          if (typeof val === 'number') setStrokeWidth(val);
                        }}
                      >
                        <Slider.Control className="slider-control">
                          <Slider.Track className="slider-track">
                            <Slider.Indicator className="slider-indicator" />
                            <Slider.Thumb
                              className="slider-thumb"
                              aria-valuetext={`${strokeWidth}px`}
                            />
                          </Slider.Track>
                        </Slider.Control>
                      </Slider.Root>
                    </div>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>
      </div>

      <main
        className={`site-main${drawerOpen ? ' is-drawer-open' : ''}`}
        style={previewStyle}
      >
        <div className="page-column">
          {filteredIcons.length > 0 ? (
            <ul className="icon-grid" role="listbox" aria-label="Icons">
              {filteredIcons.map(icon => {
                const isSelected = selectedName === icon.name;
                return (
                  <li key={icon.name} role="presentation">
                    <Tooltip.Root disabled={isMobile}>
                      <Tooltip.Trigger
                        render={
                          <button
                            type="button"
                            className="icon-tile"
                            data-icon-tile={icon.name}
                            aria-label={icon.name}
                            aria-pressed={isSelected}
                            onClick={() => handleSelectIcon(icon)}
                          >
                            {icon.status === 'experimental' && (
                              <span className="icon-dot-exp" aria-hidden="true" />
                            )}
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              dangerouslySetInnerHTML={{ __html: icon.innerSvg }}
                            />
                          </button>
                        }
                      />
                      <Tooltip.Portal>
                        <Tooltip.Positioner side="top" sideOffset={6} className="tooltip-positioner">
                          <Tooltip.Popup className="tooltip-popup">
                            <span>{icon.name}</span>
                            {icon.status === 'experimental' && (
                              <span className="tooltip-exp">experimental</span>
                            )}
                          </Tooltip.Popup>
                        </Tooltip.Positioner>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-state">No icons match the current filter.</div>
          )}
        </div>
      </main>

      <Drawer.Root
        open={drawerOpen}
        onOpenChange={open => {
          if (!open) setSelectedName(null);
        }}
        modal={isMobile}
        disablePointerDismissal={!isMobile}
        swipeDirection="down"
      >
        <Drawer.Portal>
          {isMobile && <Drawer.Backdrop className="drawer-backdrop" />}
          <Drawer.Viewport className="drawer-viewport" style={previewStyle}>
            <Drawer.Popup className="drawer-popup">
              <div className="drawer-handle" aria-hidden="true" />
              {activeIcon && (
                <Drawer.Content className="drawer-content">
                  <div className="drawer-preview">
                    <svg className="drawer-grid" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <defs>
                        <pattern
                          id="drawer-unit-grid"
                          width="1"
                          height="1"
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d="M 1 0 L 0 0 0 1"
                            fill="none"
                            stroke="currentColor"
                            strokeOpacity="0.08"
                            strokeWidth="0.08"
                          />
                        </pattern>
                      </defs>
                      <rect width="24" height="24" fill="url(#drawer-unit-grid)" />
                    </svg>
                    <div
                      className="drawer-glyph"
                      dangerouslySetInnerHTML={{
                        __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${activeIcon.innerSvg}</svg>`,
                      }}
                    />
                  </div>

                  <div className="drawer-body">
                    <div className="drawer-top">
                      <div className="drawer-heading">
                        <Drawer.Title className="drawer-name">{activeIcon.name}</Drawer.Title>
                        {activeIcon.status === 'experimental' && (
                          <span className="drawer-status" data-status="experimental">
                            experimental
                          </span>
                        )}
                      </div>
                      <Drawer.Close className="drawer-close" aria-label="Close">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 6 6 18" />
                          <path d="m6 6 12 12" />
                        </svg>
                      </Drawer.Close>
                    </div>

                    {activeIcon.tags.length > 0 && (
                      <Drawer.Description className="drawer-tags">
                        {activeIcon.tags.join(' · ')}
                      </Drawer.Description>
                    )}

                    <div className="drawer-categories">
                      {activeIcon.categories.map(category => (
                        <span key={category} className="category-chip">
                          {category}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="drawer-actions">
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() =>
                        handleCopy('Copied SVG', activeIcon.svgSource, `${activeIcon.name}.svg`)
                      }
                    >
                      Copy SVG
                    </button>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() =>
                        handleCopy(
                          'Copied JSX',
                          `<${activeIcon.componentName} />`,
                          `<${activeIcon.componentName} />`,
                        )
                      }
                    >
                      Copy JSX
                    </button>
                  </div>
                </Drawer.Content>
              )}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>

      <ToastViewportList />
    </Tooltip.Provider>
  );
}

export function IconGallery(props: IconGalleryProps) {
  return (
    <Toast.Provider timeout={2200} limit={3}>
      <IconGalleryInner {...props} />
    </Toast.Provider>
  );
}
