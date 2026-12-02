import { logoutAction } from "@/app/admin/actions";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="h-11 rounded-full border border-cabinet-600 px-4 text-sm font-medium text-cream transition hover:border-ember-400 hover:text-ember-400"
      >
        ออกจากระบบ
      </button>
    </form>
  );
}
