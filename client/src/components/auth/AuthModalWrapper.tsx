import type { ReactNode } from "react";
import { FiX } from "react-icons/fi";

interface Props {
  children: ReactNode;
  title: string;
  closePopup: () => void;
}

export const AuthModalWrapper = ({ children, title, closePopup }: Props) => {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" onClick={closePopup} />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-xl bg-cream p-8 text-deep shadow-2xl">
          <button
            type="button"
            onClick={closePopup}
            className="absolute top-3 right-3 hover:scale-110"
          >
            <FiX size={20} />
          </button>

          <span className="mb-4 block text-xl font-bold">{title}</span>

          {children}
        </div>
      </div>
    </>
  );
};