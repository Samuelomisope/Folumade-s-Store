// Checkout details check. The server checks again; this only helps the customer fix a mistake early.
import { NIGERIAN_STATES } from "../data/site.js";

export function checkDetails(d) {
  const errors = {};
  if (String(d.name || "").trim().length < 2) errors.name = "Enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(String(d.email || "").trim())) errors.email = "Enter a valid email address, for example name@email.com.";
  const phone = String(d.phone || "").replace(/[\s-]/g, "");
  if (!/^(\+234|234|0)[789][01]\d{8}$/.test(phone)) errors.phone = "Enter a Nigerian mobile number, for example 08012345678.";
  if (String(d.address || "").trim().length < 8) errors.address = "Enter the full delivery address, with street and area.";
  if (!String(d.city || "").trim()) errors.city = "Enter your city or town.";
  if (!NIGERIAN_STATES.includes(d.state)) errors.state = "Choose your state.";
  return errors;
}
