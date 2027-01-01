# AdibaOS Data Schema

All local data is stored in browser `localStorage` under these keys:

- `adibaos_items_v1`: Daily tasks and notes (`id`, `workspace`, `title`, `note`, `date`, `createdAt`)
- `adibaos_trash_v1`: Deleted items (with `deletedAt` timestamp)
- `adibaos_vault_v1`: Content Vault entries (`id`, `workspace`, `title`, `body`, `tags`)
- `adibaos_interns_v1`: ATLANTIQS interns (`id`, `name`, `role`, `task`, `status`)
- `adibaos_kanban_v1`: Kanban board tasks (`id`, `workspace`, `title`, `status`)
- `adibaos_passwords_v1`: Password Vault entries (`id`, `site`, `user`, `pass`)
- `adibaos_master_pin_v1`: Password Vault Master PIN
- `adibaos_custom_menus_v1`: Editable sidebar sections per workspace
- `adibaos_active_theme_v1`: Active UI theme (`winter` or `custom`)