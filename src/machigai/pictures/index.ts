import { doubutsuen } from './doubutsuen';
import type { Picture } from './picture';
import { uchuu } from './uchuu';
import { umi } from './umi';

/** 選べる絵。まちがいの少ない、やさしい順。 */
export const PICTURES: readonly Picture[] = [umi, doubutsuen, uchuu];
