// EDIT GUIDE: API route registration and access middleware. Feature handlers live in controllers/; see docs/EDITING_GUIDE.md.
import express from "express";
import cors from "cors";
import path from "path";

import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import partnerRoutes from "./routes/partnerRoutes";
import offerRoutes from "./routes/offerRoutes";
import campaignRoutes from "./routes/campaignRoutes";
import reportRoutes from "./routes/reportRoutes";
import adminRoutes from "./routes/adminRoutes";
import employeeRoutes from "./routes/employeeRoutes";
import clientRoutes from "./routes/clientRoutes";
import profileRoutes from "./routes/profileRoutes";
import twoFactorRoutes from "./routes/twoFactorRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import landingOfferRoutes from "./routes/landingOfferRoutes";
import merchantSearchRoutes from "./routes/merchantSearchRoutes";
import lakeeshopRoutes from "./routes/lakeeshopRoutes";
import vouchagramRoutes from "./routes/vouchagramRoutes";
import { requireEntityOwner } from "./middleware/entityPermissions";
import { adminModuleAccess } from "./middleware/adminModuleAccess";
import websiteRoutes from "./routes/websiteRoutes";

const app = express();

app.use(cors());

app.use(
  "/uploads",
  express.static(
    path.resolve(
      process.cwd(),
      "uploads"
    )
  )
);

app.use(express.json());
app.use("/api", adminModuleAccess);

app.use([
  "/api/users", "/api/partners", "/api/offers", "/api/campaigns",
  "/api/reports", "/api/admins", "/api/employees", "/api/clients",
], requireEntityOwner);

app.use("/api/auth", authRoutes);
app.use("/api/website-settings", websiteRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/partners", partnerRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use(
  "/api/landing-offers",
  landingOfferRoutes
);
app.use(
  "/api/search-merchants",
  merchantSearchRoutes
);
app.use("/api/reports", reportRoutes);
app.use("/api/admins", adminRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/clients", clientRoutes);
app.use(
  "/api/two-factor",
  twoFactorRoutes
);

app.use(
  "/uploads",
  express.static(
    path.resolve(process.cwd(), "uploads")
  )
);

app.use(
  "/api/dashboard",
  dashboardRoutes
);

app.use(
  "/api/analytics",
  analyticsRoutes
);

app.use("/api/lakeeshop", lakeeshopRoutes);
app.use("/api/vouchagram", vouchagramRoutes);

app.get("/", (_, res) => {
  res.json({
    message: "GN Alliances Backend Running",
  });
});

export default app;
