import { useEffect, useRef } from "react";
import { FiLogOut, FiUser } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../Avatar";

interface Props {
  onClose: () => void;
  onLogout: () => void;
  openProfile: () => void;
}

export const ProfilePreview = ({ onClose, onLogout, openProfile }: Props) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (previewRef.current && !previewRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  if (!user) return null;

  const onViewMore = () => {
    onClose();
    openProfile();
  };

  return (
    <div
      className="fixed right-4 top-16 z-40 w-56 rounded-2xl border border-deep/10 bg-cream py-3 text-deep shadow-md"
      ref={previewRef}
    >
      <div className="flex flex-col items-center pb-3">
        <Avatar name={user.name} src={user.avatar} className="mb-2 size-11" />
        <span className="text-sm font-medium">{user.name}</span>
        <span className="text-xs opacity-70">{user.email}</span>
      </div>

      <div className="h-px bg-deep/10" />

      <div className="pt-1">
        <button
          onClick={onViewMore}
          className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-pine/10"
        >
          <FiUser className="h-4 w-4" />
          View more
        </button>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-100"
        >
          <FiLogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
};