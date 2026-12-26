import { t, number } from '../../../app/i18n.js';
import { summarizeInventory } from '../../../app/dashboard.js';
import { Label, Panel, Text } from '../components/ui.jsx';
import { useWorkspace } from '../workspace.js';
import { Records } from './Records.jsx';

const statuses = ['good', 'low', 'out'];
function Categories({ summary }) {
  const max = summary.categories.reduce((a, c) => Math.max(a, c.count), 1);
  return (
    <Panel title="materialsByCategory" className="chart-card">
      <div className="category-chart" tabIndex="0" role="region" aria-label={t('materialsByCategory')}>
        {!!summary.categories.length && (
          <div className="bar-chart">
            {summary.categories.map((category) => {
              const count = number(category.count);
              const caption = category.name + ' · ' + t('count', { count });
              return (
                <div
                  key={category.id}
                  className="bar-column"
                  role="img"
                  data-category-id={category.id}
                  aria-label={caption}
                  title={caption}
                >
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ height: (category.count / max) * 100 + '%' }}>
                      <span className="bar-value">{count}</span>
                    </div>
                  </div>
                  <span className="bar-label">
                    <Text value={category.name} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {!summary.total && <Label id="noChartData" as="p" className="chart-empty" />}
      </div>
    </Panel>
  );
}
function Distribution({ summary }) {
  const circle = { cx: 94, cy: 94, r: 80, fill: 'none', strokeWidth: 22 };
  const share = (key) => (summary.total ? (100 * summary[key]) / summary.total : 0);
  return (
    <Panel title="stockDistribution" className="chart-card">
      <div className="donut-layout">
        <div className="donut-chart">
          <svg viewBox="0 0 188 188" aria-hidden="true">
            <circle {...circle} stroke="var(--line)" />
            {statuses.map((key, i) =>
              !summary[key] ? null : (
                <circle
                  key={key}
                  {...circle}
                  pathLength="100"
                  data-status={key}
                  stroke={'var(--' + key + '-chart)'}
                  strokeDasharray={share(key) + ' ' + (100 - share(key))}
                  strokeDashoffset={-statuses.slice(0, i).reduce((s, k) => s + share(k), 0)}
                  transform="rotate(-90 94 94)"
                >
                  <title>{t(key) + ' · ' + number(summary[key]) + ' / ' + number(summary.total)}</title>
                </circle>
              ),
            )}
          </svg>
          <div className="donut-center">
            <strong>{number(summary.total)}</strong>
            <Label id="totalMaterials" />
          </div>
        </div>
        <dl className="chart-legend">
          {statuses.map((key) => (
            <div key={key} data-status={key} className="legend-item">
              <dt>
                <span className="legend-dot" style={{ background: 'var(--' + key + '-chart)' }} />
                {t(key)}
              </dt>
              <dd>
                <strong>{number(summary[key])}</strong>
              </dd>
            </div>
          ))}
        </dl>
        {!summary.total && <Label as="p" className="chart-empty" id="noChartData" />}
      </div>
    </Panel>
  );
}
export default function Dashboard() {
  const { active, navigate } = useWorkspace();
  const summary = summarizeInventory(active);
  return (
    <>
      <div className="stats">
        {['total', ...statuses].map((key, i) => (
          <section key={key} className={'stat stat-' + i}>
            <h2>
              <button onClick={() => navigate('materials', i ? { status: key } : {})}>
                {t(i ? key : 'totalMaterials')}
              </button>
            </h2>
            <strong className="stat-value">{number(summary[key])}</strong>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <Categories summary={summary} />
        <Distribution summary={summary} />
      </div>
      <Records preview collection="materials" />
    </>
  );
}
