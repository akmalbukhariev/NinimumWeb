// Small line icons (stroke = currentColor).
type P = { size?: number; filled?: boolean };
const svg = (size: number, children: React.ReactNode, filled = false) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IconSearch = ({ size = 20 }: P) => svg(size, <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const IconMenu = ({ size = 20 }: P) => svg(size, <><path d="M4 6h16M4 12h16M4 18h10" /></>);
export const IconClose = ({ size = 20 }: P) => svg(size, <><path d="M6 6l12 12M18 6 6 18" /></>);
export const IconUser = ({ size = 22 }: P) => svg(size, <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>);
export const IconHeart = ({ size = 22, filled }: P) => svg(size, <path d="M12 20s-7-4.4-9-9.1C1.7 7.6 3.8 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.2 0 5.3 3.1 4 6.4C19 15.6 12 20 12 20Z" />, filled);
export const IconBag = ({ size = 22 }: P) => svg(size, <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>);
export const IconHome = ({ size = 22 }: P) => svg(size, <><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>);
export const IconGrid = ({ size = 22 }: P) => svg(size, <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>);
export const IconBox = ({ size = 22 }: P) => svg(size, <><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" /></>);
export const IconPin = ({ size = 18 }: P) => svg(size, <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>);
export const IconChevron = ({ size = 18, dir = 'right' }: P & { dir?: 'left' | 'right' | 'down' }) =>
  svg(size, <path d={dir === 'left' ? 'm15 6-6 6 6 6' : dir === 'down' ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6'} />);
export const IconCheck = ({ size = 14 }: P) => svg(size, <path d="m5 12 5 5 9-10" />);
export const IconEye = ({ size = 20, off }: P & { off?: boolean }) =>
  svg(size, <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</>);
export const IconTrash = ({ size = 18 }: P) => svg(size, <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>);
export const IconLocate = ({ size = 20 }: P) => svg(size, <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="7" /></>);
export const IconPinFilled = ({ size = 44 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22s-7.5-6.6-7.5-12.3a7.5 7.5 0 0 1 15 0C19.5 15.4 12 22 12 22Z" /><circle cx="12" cy="9.7" r="3" fill="#fff" /></svg>
);
export const Star = () => <span className="star">★</span>;
