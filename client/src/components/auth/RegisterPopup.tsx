import { useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { API, apiErrorMessage } from "../../api";
import { AuthModalWrapper } from "./AuthModalWrapper";
import { useAuth } from "../../context/AuthContext";

interface Props {
  closePopup: () => void;
  openLogin: () => void;
}

export const RegisterPopup = ({ closePopup, openLogin }: Props) => {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    contact: "",
    email: "",
    password: "",
    cpassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (form.password !== form.cpassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await API.post("/auth/register", {
        name: form.name,
        contact: form.contact,
        email: form.email,
        password: form.password,
      });
      toast.success("Registered successfully");
      login(res.data.token);
      closePopup();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthModalWrapper title="Register" closePopup={closePopup}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor="name">Name</label>
        <input
          type="text"
          name="name"
          id="name"
          className="rounded border p-2"
          onChange={handleChange}
          autoComplete="name"
          required
        />

        <label htmlFor="contact">Contact</label>
        <div className="flex gap-2">
          <span className="rounded border p-2 text-gray-400">+977</span>
          <input
            type="text"
            name="contact"
            id="contact"
            className="flex-1 rounded border p-2"
            onChange={handleChange}
            required
          />
        </div>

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
          autoComplete="new-password"
          required
        />

        <label htmlFor="cpassword">Confirm Password</label>
        <input
          type="password"
          name="cpassword"
          id="cpassword"
          className="rounded border p-2"
          onChange={handleChange}
          autoComplete="new-password"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="flex h-10 items-center justify-center rounded bg-moss font-semibold text-white hover:brightness-90 disabled:opacity-50"
        >
          {loading ? "..." : "Register"}
        </button>

        <div className="flex flex-col gap-1 text-center">
          <span>Already have an account?</span>
          <button type="button" onClick={openLogin} className="underline">
            Click here to Login
          </button>
        </div>
      </form>
    </AuthModalWrapper>
  );
};