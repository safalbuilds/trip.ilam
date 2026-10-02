import { useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { API, apiErrorMessage } from "../../api";
import { AuthModalWrapper } from "./AuthModalWrapper";
import { useAuth } from "../../context/AuthContext";

interface Props {
  closePopup: () => void;
  openRegister: () => void;
}

export const LoginPopup = ({ closePopup, openRegister }: Props) => {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({ email: "", password: "" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/auth/login", data);
      toast.success("Logged in");
      login(res.data.token);
      closePopup();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthModalWrapper title="Login" closePopup={closePopup}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor="email">Email</label>
        <input
          type="email"
          name="email"
          id="email"
          className="rounded border p-2"
          onChange={handleChange}
          autoComplete="email"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          type="password"
          name="password"
          id="password"
          className="rounded border p-2"
          onChange={handleChange}
          autoComplete="current-password"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="flex h-10 items-center justify-center rounded bg-moss font-semibold text-white hover:brightness-90 disabled:opacity-50"
        >
          {loading ? "..." : "Login"}
        </button>

        <div className="flex flex-col gap-1 text-center">
          <span>Don't have an account?</span>
          <button type="button" onClick={openRegister} className="underline">
            Click here to Register
          </button>
        </div>
      </form>
    </AuthModalWrapper>
  );
};