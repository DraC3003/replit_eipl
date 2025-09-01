import React, { useState, useEffect } from "react";
import PollingKeepAlive from "./components/PollingKeepAlive";
import PatientList from "./components/PatientList";
import TestTypes from "./components/TestTypes";
import CSVImport from "./components/CSVImport";
import ExcelReport from "./components/ExcelReport";
import PDFReportGenerator from "./components/PDFReportGenerator";
import DatabaseManager from "./components/DatabaseManager";
import IncubatorGrid from "./components/IncubatorGrid";
import PatientRegistration from "./components/PatientRegistration";
import Login from "./components/Login";
import "./App.css";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tabs,
  Tab,
  Box,
  CssBaseline,
  Avatar,
  Button,
  useTheme,
  useMediaQuery,
  Divider,
  Tooltip,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import PeopleIcon from "@mui/icons-material/People";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ScienceIcon from "@mui/icons-material/Science";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import TableChartIcon from "@mui/icons-material/TableChart";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import StorageIcon from "@mui/icons-material/Storage";
import GridOnIcon from "@mui/icons-material/GridOn";
import { motion } from "framer-motion";

interface ImportResult {
  success: boolean;
  stats: {
    totalRows: number;
    processedRows: number;
    patientsAdded: number;
    patientsUpdated: number;
    testResultsAdded: number;
    duplicatesSkipped: number;
    testTypesCreated: number;
    errors: string[];
  };
  message: string;
}

interface User {
  username: string;
  role: string;
}

function App() {
  const [activeTab, setActiveTab] = useState("patients");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const userData = localStorage.getItem("user");
    if (token && userData) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogin = (token: string, userData: User) => {
    setIsAuthenticated(true);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    setIsAuthenticated(false);
    setUser(null);
  };

  const handleImportComplete = (result: ImportResult) => {
    // Import completed
  };

  const navTabs = [
    { label: "Patients", value: "patients", icon: <PeopleIcon /> },
    {
      label: "Patient Registration",
      value: "register",
      icon: <AssignmentIndIcon />,
    },
    { label: "Test Types", value: "test-types", icon: <ScienceIcon /> },
    { label: "CSV Import", value: "import", icon: <UploadFileIcon /> },
    { label: "Excel Report", value: "excel", icon: <TableChartIcon /> },
    { label: "PDF Reports", value: "pdf", icon: <PictureAsPdfIcon /> },
    { label: "Database", value: "database", icon: <StorageIcon /> },
    { label: "Incubator Grid", value: "incubator", icon: <GridOnIcon /> },
  ];

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  const drawer = (
    <Box
      sx={{ width: 260 }}
      role="presentation"
      onClick={() => setDrawerOpen(false)}>
      <Toolbar />
      <Divider />
      <List>
        {navTabs.map((tab) => (
          <ListItem key={tab.value} disablePadding>
            <ListItemButton
              selected={activeTab === tab.value}
              onClick={() => setActiveTab(tab.value)}>
              <ListItemIcon>{tab.icon}</ListItemIcon>
              <ListItemText primary={tab.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <Avatar>{user?.username?.[0]?.toUpperCase() || "?"}</Avatar>
        <Typography variant="body2">{user?.username}</Typography>
        <Tooltip title="Logout">
          <IconButton color="error" onClick={handleLogout} size="small">
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}>
      <CssBaseline />
      <nav>
        <Drawer
          variant="temporary"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            width: 260,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: {
              width: 260,
              boxSizing: "border-box",
              bgcolor: "background.paper",
            },
          }}>
          {drawer}
        </Drawer>
      </nav>
      <Box
        component="main"
        sx={{ flexGrow: 1, p: { xs: 2, md: 4 }, transition: "padding 0.3s" }}>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="menu"
          onClick={() => setDrawerOpen(true)}
          sx={{ mt: 2, mb: 2 }}>
          <MenuIcon />
        </IconButton>
        <PollingKeepAlive />
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}>
          {activeTab === "patients" && <PatientList />}
          {activeTab === "register" && <PatientRegistration />}
          {activeTab === "test-types" && <TestTypes />}
          {activeTab === "import" && (
            <CSVImport onImportComplete={handleImportComplete} />
          )}
          {activeTab === "excel" && <ExcelReport />}
          {activeTab === "pdf" && <PDFReportGenerator />}
          {activeTab === "database" && <DatabaseManager />}
          {activeTab === "incubator" && <IncubatorGrid />}
        </motion.div>
      </Box>
    </Box>
  );
}

export default App;
