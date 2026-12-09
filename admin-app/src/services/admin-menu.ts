import { adminGet, adminPatch } from '@/services/admin-api';

/** One category of a restaurant's menu (#307). */
export type MenuCategory = {
  id: string;
  restaurantId: string;
  name: string;
  sortOrder: number;
};

/** One item on the menu (#307): price, availability, and where it sits. */
export type MenuItemView = {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: string;
  available: boolean;
};

export type RestaurantMenu = {
  restaurantId: string;
  categories: MenuCategory[];
  items: MenuItemView[];
};

/** #307: the staff menu browser reads the same cached menu the customers get. */
export function getRestaurantMenu(restaurantId: string): Promise<RestaurantMenu> {
  return adminGet(`/api/admin/menu/restaurants/${restaurantId}/menu`);
}

/** #307: staff flips an item's availability — the operations lever, always with a reason. */
export function setMenuItemAvailability(
  itemId: string,
  available: boolean,
  reason: string,
): Promise<MenuItemView> {
  return adminPatch(`/api/admin/menu/menu-items/${itemId}/availability`, { available, reason });
}
