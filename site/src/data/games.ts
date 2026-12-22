// The sister game sites on runlumi.app. The footer links them from every page and llms.txt lists them, so
// people and crawlers can reach the games from here. check-site.mjs fails when a page stops linking them.
import { siteOrigin } from './site';

export interface GameLink {
  name: string;
  url: string;
  /** One plain sentence for llms.txt. */
  summary: string;
}

const browserGame = (name: string, slug: string, summary: string): GameLink => ({
  name,
  url: `${siteOrigin}/webgames/${slug}`,
  summary,
});

/** Games that run in the browser, with nothing to install. */
export const browserGames: GameLink[] = [
  browserGame('Dots and Boxes', 'dots-and-boxes', 'A two-player grid game on one phone.'),
  browserGame(
    'Mental Math Sprint',
    'mental-math-sprint',
    'As many arithmetic questions as you can answer in 60 seconds.',
  ),
  browserGame(
    'Secret Word Party',
    'secret-word-party',
    'A pass-the-phone word game for 3 to 8 players.',
  ),
  browserGame(
    'Word Group Puzzle Maker',
    'word-group-maker',
    'Make a 4×4 word puzzle and share it with one link.',
  ),
  browserGame(
    'Hex Path Blocker',
    'hex-path-blocker',
    'Block hexes to stop a runner from reaching the edge.',
  ),
];

export const allBrowserGames: GameLink = {
  name: 'All browser games',
  url: `${siteOrigin}/webgames`,
  summary: 'Free games that run in the browser, with no account and nothing to install.',
};

export const mobileGames: GameLink = {
  name: 'Offline puzzle games',
  url: `${siteOrigin}/games/`,
  summary: 'Puzzle, card, board and word games for iPhone, iPad and Android that work offline.',
};

export const gameLinks: GameLink[] = [...browserGames, allBrowserGames, mobileGames];
