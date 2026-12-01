import { getMenu, notify } from "./utils.js";
import { bindFoodActions, bindImageFallbacks, foodCard } from "./components.js";

try {
  const items = await getMenu();
  const featured = items.filter((item) => item.featured && item.available).slice(0, 4);
  const grid = document.querySelector("#home-featured");
  if (grid) {
    grid.innerHTML = featured.map(foodCard).join("");
    bindFoodActions(grid, items);
    bindImageFallbacks(grid);
  }
} catch (error) {
  notify("The featured menu could not be displayed.", "error");
}
