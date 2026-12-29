<script lang="ts">
import { registerSW } from "virtual:pwa-register";

let update: (() => Promise<void>) | undefined = $state();

$effect(() => {
  // The new version waits. Calling `activate` lets it take over and reloads the page.
  const activate = registerSW({
    onNeedRefresh: () => {
      update = activate;
    },
  });
});
</script>

{#if update}
  <div
    role="alert"
    class="flex flex-col gap-3 p-4 rounded-md bg-secondary-container text-on-secondary-container type-body-medium"
  >
    Có bản mới. Hãy lưu phần đang nhập trước khi cập nhật.
    <button
      type="button"
      class="p-4 rounded-full border-primary bg-primary text-on-primary type-label-large"
      onclick={update}
    >
      Cập nhật
    </button>
  </div>
{/if}
