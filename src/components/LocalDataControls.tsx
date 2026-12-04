import { downloadLocalUserData, deleteLocalUserData } from '../lib/user-data-controls';

interface Props {
  userId: string;
}

export const LocalDataControls = ({ userId }: Props) => {
  const handleDelete = () => {
    const confirmed = window.confirm(
      'Delete this account’s locally saved ReplyAI preferences, saved replies, and feedback from this device? This does not delete your server-side history or account.',
    );
    if (!confirmed) return;
    const ok = deleteLocalUserData(userId);
    if (ok) {
      window.alert('Local ReplyAI data was deleted from this device.');
      window.location.reload();
    } else {
      window.alert('Some local data could not be deleted. Please try again.');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div>
        <h3 className="font-semibold">Your data on this device</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Export or delete local ReplyAI preferences, saved replies, and feedback. Your account, server-side reply history, and saved texting-style examples are not included.
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          const ok = downloadLocalUserData(userId);
          if (!ok) window.alert('Could not create your export. Please try again.');
        }}
        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
      >
        Export local data
      </button>
      <button
        type="button"
        onClick={handleDelete}
        className="w-full h-10 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
      >
        Delete local data from this device
      </button>
    </section>
  );
};
