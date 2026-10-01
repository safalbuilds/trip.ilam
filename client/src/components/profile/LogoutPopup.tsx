import { FiLogOut } from "react-icons/fi";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

interface Props {
  onClose: () => void;
}

export const LogoutPopup = ({ onClose }: Props) => {
  const { logout } = useAuth();

  const onlogout = () => {
    logout();
    onClose();
    toast("Logged Out");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xs rounded-2xl bg-cream p-6 text-deep shadow-xl">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
          <FiLogOut className="h-5 w-5 text-red-600" />
        </div>

        <h3 className="mb-1.5 text-base font-medium">Log out?</h3>

        <p className="mb-5 text-sm leading-relaxed opacity-70">
          You'll be signed out of your account.
        </p>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-lg border border-deep/15 py-2 text-sm">
            Cancel
          </button>

          <button
            onClick={onlogout}
            className="flex-1 rounded-lg border border-red-400 py-2 text-sm font-medium text-red-500 hover:bg-red-100"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
};