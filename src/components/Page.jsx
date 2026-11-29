import { Icon } from './ui';
import { useNav } from '../state/nav';

/**
 * Standard screen header. The <h1> is the focus target after navigation so screen reader
 * and keyboard users land at the top of the new screen.
 */
export default function Page({ title, subtitle, back = false, action, eyebrow, children, titleExtra }) {
  const nav = useNav();
  return (
    <>
      <header className="page-header">
        {back && (
          <button type="button" className="back-btn" onClick={nav.back}>
            <Icon name="chevron-left" size={22} />
            <span>Back</span>
          </button>
        )}
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <div className="page-header__row">
          <div className="page-header__text">
            <h1 id="page-title" tabIndex={-1} data-page-title>{title}</h1>
            {subtitle && <p className="subtitle">{subtitle}</p>}
          </div>
          {titleExtra}
          {action}
        </div>
      </header>
      <div className="page-body">{children}</div>
    </>
  );
}
