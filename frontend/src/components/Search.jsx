import { useLayoutEffect, useRef, useState } from 'react';
import { t, number } from '../../../app/i18n.js';
import { searchRecords } from '../../../app/search.js';
import { Icon, Text } from './ui.jsx';

export default function Search({ data, ready, navigate }) {
  const input = useRef(null),
    popup = useRef(null),
    composing = useRef(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const results = open && ready ? searchRecords(data, query) : [];
  const empty = !ready ? 'searchUnavailable' : query.trim() ? 'searchNoResults' : 'searchStart';
  function show(next = true) {
    setOpen(next);
    setActive(-1);
  }
  function select(index) {
    const row = results[index];
    if (!row) return;
    setQuery('');
    show(false);
    navigate(row.collection, {}, row.id);
  }
  function keydown(e) {
    if (composing.current || e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      show(false);
    }
    if (e.key === 'Tab') show(false);
    if (e.key === 'Enter' && open) {
      e.preventDefault();
      select(Math.max(0, active));
    }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      setOpen(true);
      const count = results.length || (ready ? searchRecords(data, query).length : 0);
      if (count)
        setActive(
          e.key === 'ArrowDown' ? (active + 1) % count : ((active < 0 ? 0 : active) + count - 1) % count,
        );
    }
  }
  useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const vp = window.visualViewport;
      const bottom = vp ? vp.offsetTop + vp.height : innerHeight;
      popup.current.style.maxBlockSize =
        Math.max(0, Math.min(480, bottom - input.current.getBoundingClientRect().bottom - 18)) + 'px';
    }
    position();
    const targets = [window, window.visualViewport].filter(Boolean);
    for (const target of targets)
      for (const event of ['resize', 'scroll']) target.addEventListener(event, position);
    return () => {
      for (const target of targets)
        for (const event of ['resize', 'scroll']) target.removeEventListener(event, position);
    };
  }, [open]);
  useLayoutEffect(() => {
    popup.current.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  return (
    <div
      className="global-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <label htmlFor="global-search-input" className="visually-hidden">
        {t('globalSearchLabel')}
      </label>
      <div className="search-input-wrap">
        <Icon name="search" />
        <input
          ref={input}
          id="global-search-input"
          type="search"
          role="combobox"
          autoComplete="off"
          spellCheck="false"
          aria-label={t('globalSearchLabel')}
          placeholder={t('globalSearch')}
          aria-autocomplete="list"
          aria-controls="global-search-results"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-describedby="global-search-help"
          aria-activedescendant={results[active] ? 'global-search-option-' + active : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            show(!composing.current);
          }}
          onFocus={() => show()}
          onClick={() => show()}
          onKeyDown={keydown}
          onCompositionStart={() => {
            composing.current = true;
            show(false);
          }}
          onCompositionEnd={() => {
            composing.current = false;
            show();
          }}
        />
        <button
          className="search-clear"
          hidden={!query}
          aria-label={t('searchClear')}
          title={t('searchClear')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery('');
            input.current.focus();
            show();
          }}
        >
          <Icon name="x" />
        </button>
      </div>
      <span className="visually-hidden" id="global-search-help">
        {t('searchKeyboardHint')}
      </span>
      <div
        ref={popup}
        id="global-search-results"
        className="search-results"
        role="listbox"
        hidden={!open}
        aria-label={t('searchResults')}
      >
        {!results.length && <div className="search-empty">{t(empty)}</div>}
        {[...new Set(results.map((row) => row.collection))].map((group) => (
          <div
            key={group}
            className="search-group"
            role="group"
            aria-labelledby={'global-search-group-' + group}
          >
            <div className="search-group-label" id={'global-search-group-' + group}>
              {t(group)}
            </div>
            {results.map(
              (row, i) =>
                group === row.collection && (
                  <div
                    key={row.id}
                    role="option"
                    className="search-result"
                    id={'global-search-option-' + i}
                    aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(i)}
                    onPointerMove={(e) => {
                      if (e.pointerType === 'mouse') setActive(i);
                    }}
                  >
                    <span className="search-result-content">
                      <strong>
                        <Text value={row.name} />
                      </strong>
                      {row.detail && (
                        <small>
                          <Text value={row.detail} />
                        </small>
                      )}
                    </span>
                  </div>
                ),
            )}
          </div>
        ))}
      </div>
      <span className="visually-hidden" role="status">
        {open && (results.length ? t('searchResultCount', { count: number(results.length) }) : t(empty))}
      </span>
    </div>
  );
}
