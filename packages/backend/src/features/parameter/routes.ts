import { Router, Request, Response } from "express";
import { companyService } from "./company.service";
import { inherenService } from "./inheren.service";
import { kpmrService } from "./kpmr.service";
import { matrixProfilRisikoService } from "./matrix.service";
import { sandiAcuanService } from "./sandi-acuan.service";
import { matrixDataSourceService } from "./matrix-datasource.service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/companies", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await companyService.list(req.query.search as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/companies/types", async (_req: Request, res: Response<ApiResponse>) => {
  try {
    const types = await companyService.getCompanyTypes();
    res.json({ success: true, data: types });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/companies/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await companyService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/companies", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await companyService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/companies/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await companyService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/companies/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await companyService.delete(req.params.id);
    res.json({ success: true, message: "Company deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/inheren", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await inherenService.list(req.query.riskType as string, req.query.status as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/inheren/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await inherenService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/inheren", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await inherenService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/inheren/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await inherenService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/inheren/:id/thresholds", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await inherenService.updateThresholds(req.params.id, req.body.thresholds);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/inheren/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await inherenService.delete(req.params.id);
    res.json({ success: true, message: "Parameter Inheren deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/kpmr", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await kpmrService.list(req.query.riskType as string, req.query.status as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/kpmr/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await kpmrService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/kpmr", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await kpmrService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/kpmr/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await kpmrService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/kpmr/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await kpmrService.delete(req.params.id);
    res.json({ success: true, message: "Parameter KPMR deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/matrix-profil-risiko", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixProfilRisikoService.list(req.query.riskType as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/matrix-profil-risiko/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixProfilRisikoService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/matrix-profil-risiko", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixProfilRisikoService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/matrix-profil-risiko/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixProfilRisikoService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/matrix-profil-risiko/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await matrixProfilRisikoService.delete(req.params.id);
    res.json({ success: true, message: "Matrix deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/sandi-acuan", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await sandiAcuanService.listDatasourceCodes(req.query.riskType as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/sandi-acuan/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await sandiAcuanService.getDatasourceCodeById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/sandi-acuan", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await sandiAcuanService.createDatasourceCode(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/sandi-acuan/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await sandiAcuanService.updateDatasourceCode(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/sandi-acuan/:id/pic-mapping", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await sandiAcuanService.updatePicMapping(req.params.id, req.body.mappings);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/sandi-acuan/:id/pic-companies", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const companyIds = await sandiAcuanService.resolvePicCompanies(req.params.id);
    res.json({ success: true, data: companyIds });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/matrix-data-source", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixDataSourceService.list(req.query.riskType as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/matrix-data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixDataSourceService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/matrix-data-source", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixDataSourceService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/matrix-data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixDataSourceService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/matrix-data-source/bulk", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await matrixDataSourceService.bulkUpdate(req.body.items);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/matrix-data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await matrixDataSourceService.delete(req.params.id);
    res.json({ success: true, message: "Matrix Data Source deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
