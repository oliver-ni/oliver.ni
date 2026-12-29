// Runs in the page's head, before anything is drawn, so the page never shows the wrong time of day.
import { colorPage, phaseNow } from './daylight.ts';
import { retryPage } from './retry.ts';

retryPage();
colorPage(phaseNow());
