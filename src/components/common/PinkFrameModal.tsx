import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { playSfx } from '../../utils/soundFx';

export const PINK_MODAL_INPUT_CLASS =
  'w-full rounded-[10px] bg-white/62 border-[0.5px] border-[#E7C2D2] text-xs text-[#7E5C4E] placeholder:text-[#A07B8C] focus:outline-hidden focus:border-[#D56989] focus:bg-white/80 transition-colors duration-200 ease-out';

export const PINK_MODAL_BTN_PRIMARY_CLASS =
  'lg-spring-btn rounded-full border-[0.5px] border-[#E297B4] bg-[#FADAE7]/88 hover:bg-[#F6C8DB]/94 text-xs font-bold text-[#8E1B4A] cursor-pointer transition-colors duration-200 ease-out';

export const PINK_MODAL_BTN_SOFT_CLASS =
  'lg-spring-btn rounded-full border-[0.5px] border-[#E7C2D2] bg-white/55 hover:bg-white/78 text-xs font-medium text-[#7E5C4E] cursor-pointer transition-colors duration-200 ease-out';

export const PINK_MODAL_GLASS_ROW_STYLE: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.44)',
  borderColor: 'rgba(213, 105, 137, 0.22)',
};

interface PinkFrameModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  maxHeightClass?: string;
  zIndexClass?: string;
  bodyClassName?: string;
  children: React.ReactNode;
  asForm?: boolean;
  onSubmit?: (e: React.FormEvent) => void;
  closeOnBackdrop?: boolean;
  closeAriaLabel?: string;
  hideHeaderBorder?: boolean;
}

export const PinkFrameModal: React.FC<PinkFrameModalProps> = ({
  isOpen,
  onClose,
  title,
  headerRight,
  footer,
  maxWidthClass = 'max-w-sm',
  maxHeightClass = 'max-h-[84dvh]',
  zIndexClass = 'z-[90]',
  bodyClassName = 'px-4 py-3.5 space-y-3',
  children,
  asForm = false,
  onSubmit,
  closeOnBackdrop = true,
  closeAriaLabel = '关闭',
  hideHeaderBorder = false,
}) => {
  if (!isOpen || typeof document === 'undefined') return null;

  const handleClose = () => {
    playSfx('close');
    onClose();
  };

  const innerContent = (
    <>
      {(title !== undefined || headerRight !== undefined) && (
        <header
          className={`shrink-0 flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 ${
            hideHeaderBorder ? '' : 'border-b-[0.5px] border-[#D56989]/22'
          }`}
        >
          <div className="min-w-0 flex-1 flex items-center gap-2">
            {typeof title === 'string' ? (
              <h2 className="text-sm font-bold text-[#7E5C4E] truncate tracking-tight">
                {title}
              </h2>
            ) : (
              title
            )}
          </div>
          <div className="shrink-0 flex items-center gap-1.5">
            {headerRight}
            <button
              type="button"
              onClick={handleClose}
              aria-label={closeAriaLabel}
              className="lg-spring-btn w-7 h-7 rounded-full bg-white/58 hover:bg-white/82 border-[0.5px] border-[#E5BDD0] flex items-center justify-center text-[#9B7B6D] hover:text-[#7E5C4E] cursor-pointer transition-colors duration-200 ease-out"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      <div className={`flex-1 min-h-0 overflow-y-auto ${bodyClassName}`}>{children}</div>

      {footer && (
        <footer className="shrink-0 px-4 pt-2.5 pb-3.5 border-t-[0.5px] border-[#D56989]/20">
          {footer}
        </footer>
      )}
    </>
  );

  const shellClassName = `relative z-10 flex flex-col flex-1 min-h-0 w-full rounded-[12px] overflow-hidden text-[#7E5C4E]`;

  const glassStyle: React.CSSProperties = {
    background:
      'linear-gradient(155deg, rgba(255, 244, 248, 0.78) 0%, rgba(253, 229, 239, 0.68) 52%, rgba(255, 247, 250, 0.76) 100%)',
    backdropFilter: 'blur(20px) saturate(145%)',
    WebkitBackdropFilter: 'blur(20px) saturate(145%)',
    boxShadow: 'inset 0 0.5px 1px rgba(255, 255, 255, 0.85)',
  };

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4`}
      style={{
        background:
          'radial-gradient(80% 55% at 18% 24%, rgba(244, 184, 206, 0.30) 0%, transparent 72%), radial-gradient(75% 55% at 84% 78%, rgba(252, 214, 228, 0.28) 0%, transparent 72%), rgba(82, 42, 58, 0.20)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
      }}
      onClick={closeOnBackdrop ? handleClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`lg-modal-enter relative w-full ${maxWidthClass} ${maxHeightClass} flex flex-col rounded-[16px] overflow-hidden`}
        style={{
          padding: '19px 19px',
          boxShadow: '0 20px 52px -18px rgba(132, 48, 82, 0.32)',
        }}
      >
        {/* Inner translucent light-pink frosted glass panel (replaces cream center) */}
        {asForm ? (
          <form onSubmit={onSubmit} className={shellClassName} style={glassStyle}>
            {innerContent}
          </form>
        ) : (
          <div className={shellClassName} style={glassStyle}>
            {innerContent}
          </div>
        )}

        {/* 9-slice pink plaid + gold line + 4 corner stars overlay (keeps stars unstretched) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            borderStyle: 'solid',
            borderWidth: '35px 35px',
            borderColor: 'transparent',
            borderImageSource: "url('/assets/tarot/modal_frame_pink.webp')",
            borderImageSlice: '98 100 98 100',
            borderImageRepeat: 'round',
          }}
        />
      </div>
    </div>,
    document.body
  );
};
