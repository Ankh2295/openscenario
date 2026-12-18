import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Cloud,
  CloudRain,
  Coffee,
  Download,
  Github,
  Heart,
  Leaf,
  MapPin,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  Wallet,
  Wrench,
} from 'lucide-react';
import { getDayContext, SeedSchema } from '@openscenario/engine';
import { cafe } from '@openscenario/scenarios';
import { CafeScene } from './components/CafeScene';
import { DecisionForm } from './components/DecisionForm';
import { DailyReport } from './components/DailyReport';
import { RunHistory } from './components/RunHistory';
import { Modal } from './components/Modal';
import { money, signedMoney } from './format';
import { challengeLink } from './persistence';
import { useCafe } from './useCafe';

const repo = 'https://github.com/Ankh2295/openscenario';
const eventIcons = { sun: Sun, rain: CloudRain, cloud: Cloud, sparkles: Sparkles, tool: Wrench };

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="OpenScenario home">
      <span className="brand-symbol">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span>
        open<span>scenario</span>
        <i>✳</i>
      </span>
    </a>
  );
}

export default function App() {
  const game = useCafe();
  const { run } = game;
  const [dialog, setDialog] = useState<'new' | 'share' | 'rules' | null>(null);
  const [newSeed, setNewSeed] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const importInput = useRef<HTMLInputElement>(null);
  const { event } = getDayContext(cafe, run);
  const completedDays = run.history.length;
  const profit = run.cashCents - cafe.startingCashCents;
  const active = run.status === 'active';
  const currentReport = game.report ?? (!active ? run.history.at(-1) : null);
  const displayEvent = currentReport?.event ?? event;
  const EventIcon = eventIcons[displayEvent.icon];
  const seedCheck = SeedSchema.safeParse(newSeed);

  const openNew = () => {
    setNewSeed(`cafe-${crypto.randomUUID().slice(0, 8)}`);
    setDialog('new');
  };
  const restart = (e: FormEvent) => {
    e.preventDefault();
    if (!seedCheck.success) return;
    game.restart(seedCheck.data);
    setDialog(null);
  };

  return (
    <>
      <a className="skip-link" href="#cafe">
        Skip to your café
      </a>
      <header className="site-header">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#cafe" className="nav-active">
            The playground
          </a>
          <a href={`${repo}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">
            For the builders <ArrowUpRight size={12} />
          </a>
        </nav>
        <a
          className="github-link"
          href={repo}
          aria-label="OpenScenario on GitHub"
          target="_blank"
          rel="noreferrer"
        >
          <Github size={16} />
          <span>Open source, open possibilities</span>
          <ArrowUpRight size={12} />
        </a>
      </header>
      <main id="top">
        <section className="hero" aria-labelledby="hero-heading">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="tiny-sun">✳</span> A PLAYGROUND FOR THE “WHAT IF?”
            </span>
            <h1 id="hero-heading">
              A small café.
              <br />A thousand <em>possibilities.</em>
            </h1>
            <p>
              Some stories start with a big idea.
              <br />
              Yours starts with a good cup of coffee.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="#cafe">
                Step behind the counter <ArrowDown size={15} />
              </a>
              <button className="text-button" onClick={() => setDialog('rules')}>
                How to play <ArrowUpRight size={14} />
              </button>
            </div>
            <div className="hero-facts">
              <span>
                <Check size={12} /> No sign-up
              </span>
              <span>
                <Check size={12} /> No right answers
              </span>
              <span>
                <Check size={12} /> Just a little curiosity
              </span>
            </div>
          </div>
          <div className="hero-art">
            <div className="art-sticker">
              <span>THE EVERYDAY</span>
              <strong>
                is full of
                <br />
                <em>possibility.</em>
              </strong>
              <span className="sticker-star">✳</span>
            </div>
            <CafeScene />
            <div className="art-location">
              <MapPin size={12} /> A little corner of your imagination <span>EST. DAY 01</span>
            </div>
          </div>
        </section>
        <div className="chapter-divider">
          <span className="chapter-tag">SCENARIO 001</span>
          <span>30 days, one café</span>
          <span className="divider-line" />
          <span className="difficulty">
            <span />
            <span />
            <span /> A GOOD PLACE TO START
          </span>
        </div>
        <section id="cafe" className="game" aria-labelledby="cafe-heading">
          <div className="game-heading">
            <div>
              <span className="eyebrow">YOUR LITTLE EXPERIMENT</span>
              <h2 id="cafe-heading">Welcome to the neighborhood.</h2>
              <p>
                A fresh start, {money(cafe.startingCashCents)} in the till, and a whole lot to
                figure out.
              </p>
            </div>
            <div className="game-actions">
              <button
                className="button secondary"
                onClick={() => {
                  setCopyStatus('');
                  setDialog('share');
                }}
              >
                <Share2 size={14} /> Share challenge
              </button>
              <button
                className="icon-button"
                aria-label="New run"
                title="New run"
                onClick={openNew}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
          <div className="run-meta">
            <span>
              <span className={`saved-dot ${game.saved ? 'is-saved' : ''}`} />
              {game.saved ? 'Saved on this device' : 'Saves after each day'}
            </span>
            <span>
              CHALLENGE <code data-testid="challenge-seed">{run.seed}</code>
            </span>
          </div>
          {game.notice && (
            <p className="notice" role="status">
              {game.notice}
            </p>
          )}
          {game.error && (
            <p className="error-notice" role="alert">
              {game.error}
            </p>
          )}
          <div className="stat-grid">
            <div className="stat-card day-stat">
              <span className="stat-icon">
                <Coffee size={18} />
              </span>
              <span>YOUR CHAPTER</span>
              <strong>
                {String(Math.min(run.day, cafe.durationDays)).padStart(2, '0')}
                <small> / {cafe.durationDays}</small>
              </strong>
              <span className="stat-caption">
                {active ? 'A new day to make it work' : 'The end of this chapter'}
              </span>
              <div className="day-progress">
                <span style={{ width: `${(completedDays / cafe.durationDays) * 100}%` }} />
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">
                <Wallet size={18} />
              </span>
              <span>CASH IN THE TILL</span>
              <strong data-testid="cash">{money(run.cashCents)}</strong>
              <span className={`stat-caption ${profit < 0 ? 'negative' : 'positive'}`}>
                {signedMoney(profit)} since opening
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-icon">
                <Heart size={18} />
              </span>
              <span>NEIGHBORHOOD REPUTATION</span>
              <strong>
                {run.reputation}
                <small> / 100</small>
              </strong>
              <span className="stat-caption">
                {run.reputation >= 75
                  ? 'You’re becoming a local favorite'
                  : run.reputation >= 45
                    ? 'A few familiar faces, and growing'
                    : 'A chance to win them back'}
              </span>
            </div>
            <div className="stat-card goal-stat">
              <span className="stat-icon">
                <Leaf size={18} />
              </span>
              <span>THE NOT-SO-SMALL GOAL</span>
              <strong>
                Keep the
                <br />
                good going.
              </strong>
              <span className="stat-caption">Keep your doors open for 30 days.</span>
            </div>
          </div>
          {!active && (
            <section
              className={`ending ${run.status === 'bankrupt' ? 'ending-loss' : ''}`}
              aria-labelledby="ending-heading"
            >
              <span className="eyebrow">
                {run.status === 'completed'
                  ? 'LOOK WHAT YOU BUILT'
                  : 'EVERY EXPERIMENT TEACHES YOU SOMETHING'}
              </span>
              <h2 id="ending-heading">
                {run.status === 'completed'
                  ? 'Thirty days. Your own little success story.'
                  : 'The doors close. The learning doesn’t.'}
              </h2>
              <p>
                {run.status === 'completed'
                  ? `You finished with ${money(run.cashCents)} and a reputation of ${run.reputation}. There’s always another way to tell this story.`
                  : 'There isn’t enough cash to cover the next day’s minimum team, rent, and any announced repair. Try again with what you’ve learned.'}
              </p>
              <button className="button primary" onClick={openNew}>
                Start another chapter <ArrowRight size={15} />
              </button>
            </section>
          )}
          <div className="game-layout">
            <div className="story-column">
              <section
                className={`forecast-card forecast-${displayEvent.icon}`}
                aria-labelledby="forecast-heading"
              >
                <div className="forecast-top">
                  <span className="eyebrow">
                    {currentReport
                      ? 'THE DAY YOU JUST LIVED'
                      : `DAY ${run.day} · THE NEIGHBORHOOD TODAY`}
                  </span>
                  <span className="weather-icon">
                    <EventIcon size={34} strokeWidth={1.3} />
                  </span>
                </div>
                <h2 id="forecast-heading">{displayEvent.title}</h2>
                <p>{displayEvent.description}</p>
                <div className="forecast-tags">
                  <span>{Math.round(displayEvent.demandMultiplier * 100)}% usual demand</span>
                  <span>
                    {displayEvent.extraCostCents
                      ? `${money(displayEvent.extraCostCents)} repair cost`
                      : 'No extra operating costs'}
                  </span>
                </div>
              </section>
              <RunHistory run={run} />
              <section className="field-note">
                <span className="note-icon">
                  <BookOpen size={20} />
                </span>
                <div>
                  <span className="eyebrow">A NOTE FROM THE NEIGHBORHOOD</span>
                  <h3>Small decisions. Real trade-offs.</h3>
                  <p>
                    More stock means fewer missed orders, but more potential waste. Higher prices
                    can help your margin and turn customers away. There’s room to experiment.
                  </p>
                  <button className="text-button" onClick={() => setDialog('rules')}>
                    Understand the little details <ArrowRight size={13} />
                  </button>
                </div>
              </section>
              <div className="save-tools">
                <span>
                  <ShieldCheck size={14} /> Your story stays in your browser.
                </span>
                <div>
                  <button className="text-button" onClick={game.exportRun}>
                    <Download size={13} /> Export run
                  </button>
                  <button className="text-button" onClick={() => importInput.current?.click()}>
                    <Upload size={13} /> Import run
                  </button>
                  <input
                    ref={importInput}
                    className="sr-only"
                    type="file"
                    accept=".json,application/json"
                    aria-label="Import a saved run"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void game.importRun(file);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="decision-column">
              {currentReport ? (
                <DailyReport
                  report={currentReport}
                  nextDay={active ? run.day : null}
                  onContinue={game.closeReport}
                />
              ) : (
                <DecisionForm
                  key={`${run.seed}:${run.day}:${game.revision}`}
                  run={run}
                  onOpen={game.openDay}
                />
              )}
            </div>
          </div>
        </section>
        <section className="community" aria-labelledby="community-heading">
          <div className="community-heading">
            <span className="eyebrow">THIS IS ONLY THE FIRST CHAPTER</span>
            <h2 id="community-heading">
              Built for playing.
              <br />
              <em>Made for building together.</em>
            </h2>
            <p>Today, a neighborhood café. Tomorrow? That part is open.</p>
          </div>
          <div className="community-copy">
            <p>
              OpenScenario is a small, open-source home for interactive “what if?” stories. Help
              improve the simulation, shape a new scenario, make it more accessible, or write a
              clearer explanation.
            </p>
            <a
              className="button outline"
              href={`${repo}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
            >
              Find your first contribution <ArrowUpRight size={15} />
            </a>
            <div className="contribution-tags">
              <span>Simulation</span>
              <span>Design</span>
              <span>Accessibility</span>
              <span>Stories</span>
            </div>
          </div>
        </section>
        <p className="model-note">
          A fictional learning simulation, not a financial forecast. No accounts, trackers, or paid
          APIs. Just you and a few possibilities.
        </p>
      </main>
      <footer className="site-footer">
        <Brand />
        <span>Good things start with “what if?”</span>
        <div>
          <a href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`}>Licenses</a>
          <a href={`${repo}/blob/main/docs/SCENARIO_FORMAT.md`}>
            Scenario format <ArrowUpRight size={12} />
          </a>
          <a href={repo}>
            <Github size={14} /> GitHub
          </a>
        </div>
      </footer>

      <Modal
        open={dialog === 'new'}
        title="A fresh start?"
        id="new-run"
        onClose={() => setDialog(null)}
      >
        <p>
          Starting again replaces the run saved on this device. Export it first if you’d like to
          keep a copy. Use the same seed to replay the same neighborhood events.
        </p>
        <form onSubmit={restart}>
          <label className="modal-label">
            Challenge seed
            <input
              aria-label="Challenge seed"
              value={newSeed}
              maxLength={48}
              onChange={(e) => setNewSeed(e.target.value)}
              required
            />
          </label>
          {!seedCheck.success && <p className="form-error">{seedCheck.error.issues[0].message}</p>}
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={() => setDialog(null)}>
              Keep my café
            </button>
            <button type="submit" className="button primary" disabled={!seedCheck.success}>
              Start fresh <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        open={dialog === 'share'}
        title="Same beginning. A different story."
        id="share"
        onClose={() => setDialog(null)}
      >
        <p>
          Share the starting challenge, not your personal progress. The seed fixes neighborhood
          events and demand variation; each player’s choices shape the outcome.
        </p>
        <label className="modal-label">
          Challenge link
          <input
            readOnly
            aria-label="Challenge link"
            value={challengeLink(run.seed)}
            onFocus={(e) => e.target.select()}
          />
        </label>
        <button
          className="button primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(challengeLink(run.seed));
              setCopyStatus('Link copied. A new story is on its way.');
            } catch {
              setCopyStatus('Clipboard access is unavailable. Select and copy the link above.');
            }
          }}
        >
          Copy link <Share2 size={14} />
        </button>
        <p className="copy-status" role="status">
          {copyStatus}
        </p>
      </Modal>
      <Modal
        open={dialog === 'rules'}
        title="A little room to figure things out."
        id="rules"
        onClose={() => setDialog(null)}
      >
        <div className="rules">
          <p>
            <strong>1. Plan your day.</strong> Price your coffee and croissants, buy today’s
            supplies, and choose your team. The budget includes all supplies, staffing, rent, and
            any announced repair.
          </p>
          <p>
            <strong>2. Open the doors.</strong> Demand responds to prices, reputation, neighborhood
            events, and a small seeded variation. Each barista can serve {cafe.capacityPerStaff}{' '}
            items per day. Limited capacity is shared proportionally between products.
          </p>
          <p>
            <strong>3. Read the story.</strong> Revenue minus the whole day’s costs is your profit.
            Unsold supplies are discarded, not charged again. Fulfilled demand determines
            satisfaction, which nudges reputation.
          </p>
          <p>
            <strong>4. Keep going.</strong> Reach day 30 with enough cash to stay open along the
            way. A run ends early if the next day’s minimum team, rent, and announced fees are
            unaffordable.
          </p>
          <p>
            <strong>No hidden cloud.</strong> Saves are local, portable, and replayed from your
            decisions. A challenge link shares only the seed. This is a simplified teaching model,
            not business advice.
          </p>
        </div>
        <button className="button primary" onClick={() => setDialog(null)}>
          Let’s give it a go <ChevronDown size={14} />
        </button>
      </Modal>
    </>
  );
}
