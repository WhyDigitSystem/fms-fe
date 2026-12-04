import Lottie from "lottie-react";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  Truck,
  User,
  Package,
  MapPin,
  Route,
  ClipboardList
} from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { authAPI } from "../../api/authAPI";
import truckAnimation from "../../assets/lottieflow-ecommerce.json";
import {
  loginStart,
  loginSuccess,
  stopLoading,
} from "../../store/slices/authSlice";
import { encryptPassword } from "../../utils/PasswordEnc";
import ForgotPassword from "./ForgotPassword";
import apiClient from "../../api/apiClient";
import eFitLogo from "../../assets/EfitLogo.png";

const AuthForm = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { loading: authLoading } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Store EFIT Logo in localStorage as Base64
  const storeLogoInLocalStorage = async () => {
    try {
      // Check if logo is already stored
      if (localStorage.getItem("eFitLogo")) {
        return;
      }

      const response = await fetch(eFitLogo);
      const blob = await response.blob();

      const reader = new FileReader();

      reader.onloadend = () => {
        if (reader.result) {
          localStorage.setItem("eFitLogo", reader.result);
          console.log("EFIT Logo stored successfully in localStorage");
        }
      };

      reader.onerror = () => {
        console.error("Failed to convert EFIT Logo to Base64");
      };

      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Error storing EFIT Logo:", error);
    }
  };

  const getScreenAccess = async (orgId, role) => {
    try {
      console.log("Fetching screen access for:", { orgId, role });
      const response = await apiClient.get(
        `/api/roles/getRolesPermissionHeaderByRoleandOrgid?orgid=${orgId}&role=${role}`,
      );

      const userList = response?.paramObjectsMap?.userVO;
      console.log("Screen Access Response:", userList);

      if (Array.isArray(userList) && userList.length > 0) {
        const rolePermissions = userList[0]?.rolesPermissionVO || [];

        const screenAccessMap = {};
        rolePermissions.forEach((screen) => {
          screenAccessMap[screen.screenId] = {
            screenName: screen.screenName,
            canRead: screen.canRead,
            canWrite: screen.canWrite,
            canDelete: screen.canDelete,
          };
        });

        localStorage.setItem("screenAccess", JSON.stringify(screenAccessMap));
        console.log("Screen access stored successfully:", screenAccessMap);
      }
    } catch (error) {
      console.error("Error fetching screen permissions:", error);
    }
  };

  // ✅ Fetch and store company modes + operationStartUp
  const getCompanyModes = async (orgId) => {
    try {
      console.log("Fetching company modes for orgId:", orgId);
      const response = await apiClient.get(
        `/api/basicmaster/getCompanyMode?orgId=${orgId}`,
      );

      console.log("Company Mode Response:", response);

      const map = response?.paramObjectsMap;
      const companyModes = map?.companyMode;
      const operationStartUp = map?.operationStartUp;

      if (response?.status && Array.isArray(companyModes)) {
        // Full list with IDs
        localStorage.setItem("companyModes", JSON.stringify(companyModes));

        // Just mode names for quick dropdown usage
        const modeNames = companyModes.map((item) => item.mode);
        localStorage.setItem("modeOptions", JSON.stringify(modeNames));

        // Lookup maps: { id: mode } and { mode: id }
        const modeById = {};
        const idByMode = {};
        companyModes.forEach(({ id, mode }) => {
          modeById[id] = mode;
          idByMode[mode] = id;
        });
        localStorage.setItem("modeById", JSON.stringify(modeById));
        localStorage.setItem("idByMode", JSON.stringify(idByMode));

        console.log("Company modes stored successfully:", companyModes);
      } else {
        console.warn("Company modes not available or invalid response");
      }

      // ✅ Store operationStartUp even if modes array is missing
      if (operationStartUp != null && operationStartUp !== "") {
        localStorage.setItem("operationStartUp", String(operationStartUp));
        console.log("Operation StartUp stored:", operationStartUp);
      } else {
        console.warn("operationStartUp not present in response");
      }

      // ✅ NEW: Persist PSR config (psrNumberFormat, separatorFormat, sequenceLength)
      // Keys match what ConfigForm's persistPSRConfig/readPSRConfig expect.
      if (map) {
        if (map.psrNumberFormat !== undefined && map.psrNumberFormat !== null) {
          localStorage.setItem(
            "psrNumberFormat",
            String(map.psrNumberFormat),
          );
        }
        if (map.separatorFormat !== undefined && map.separatorFormat !== null) {
          localStorage.setItem(
            "psrSeparator",
            String(map.separatorFormat),
          );
        }
        if (map.sequenceLength !== undefined && map.sequenceLength !== null) {
          localStorage.setItem(
            "psrSequenceLength",
            String(map.sequenceLength),
          );
        }

        console.log("PSR config stored:", {
          psrNumberFormat: localStorage.getItem("psrNumberFormat"),
          psrSeparator: localStorage.getItem("psrSeparator"),
          psrSequenceLength: localStorage.getItem("psrSequenceLength"),
        });
      }
    } catch (error) {
      console.error("Error fetching company modes:", error);
      // Non-blocking — login should still succeed
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);
    dispatch(loginStart());

    try {
      const loginPayload = {
        userName: username,
        password: encryptPassword(password),
      };

      console.log("Sending login payload:", loginPayload);

      const response = await authAPI.login(loginPayload);
      console.log("Login API success:", response);

      const statusFlag = response?.status;

      // Check if login success or failure
      if (!statusFlag) {
        const errorMsg =
          response?.paramObjectsMap?.errorMessage ||
          response?.paramObjectsMap?.message ||
          "Login failed. Please try again.";

        setErrorMessage(errorMsg);
        setLoading(false);
        dispatch(stopLoading());
        return; // STOP execution → do not navigate
      }

      // Only on success
      const userVO = response?.paramObjectsMap?.userVO || {};
      // Store EFIT Logo in localStorage
      await storeLogoInLocalStorage();

      dispatch(
        loginSuccess({
          name: userVO.userName || username,
          email: userVO.email || username,
          token: userVO.token,
          userData: userVO,
          ...response.data,
        }),
      );

      // Store user data in localStorage exactly like your original component
      if (userVO) {
        localStorage.setItem("userData", JSON.stringify(userVO));
        localStorage.setItem("authToken", userVO?.token);
        localStorage.setItem("userName", userVO?.userName);
        localStorage.setItem("userType", userVO?.userType);
        localStorage.setItem("email", userVO?.email);
        localStorage.setItem("nickName", userVO?.nickName);
        localStorage.setItem("orgId", userVO.orgId);
        localStorage.setItem("usersId", userVO.usersId);
        localStorage.setItem("employeeName", userVO.employeeName);
        localStorage.setItem("employeeCode", userVO.employeeCode);
        // localStorage.setItem("branch", userVO.branch);
        // localStorage.setItem("branchCode", userVO.branchCode);
        localStorage.setItem("department", userVO.department);
        localStorage.setItem("designation", userVO.designation);
        localStorage.setItem("companyName", userVO.companyName);

        // Store roles and screens exactly like original
        const userRoleVO = userVO.roleVO;
        if (userRoleVO && userRoleVO.length > 0) {
          const roles = userRoleVO.map((row) => ({
            role: row.role,
          }));
          localStorage.setItem("ROLES", JSON.stringify(roles));

          // Store roles array for screen access
          localStorage.setItem("ROLE", JSON.stringify(userRoleVO));

          // Store screens exactly like original
          let allScreensVO = [];
          userRoleVO.forEach((roleObj) => {
            roleObj.responsibilityVO.forEach((responsibility) => {
              if (responsibility.screensVO) {
                allScreensVO = allScreensVO.concat(responsibility.screensVO);
              }
            });
          });
          allScreensVO = [...new Set(allScreensVO)];
          localStorage.setItem("screens", JSON.stringify(allScreensVO));

          // Get screen access for the first role
          const firstRole = roles[0]?.role;
          if (firstRole) {
            await getScreenAccess(userVO.orgId, firstRole);
          }
        }

        // ✅ Fetch and store company modes + operationStartUp (before navigation)
        await getCompanyModes(userVO.orgId);

        localStorage.setItem("token", userVO.token);
        localStorage.setItem("tokenId", userVO.tokenId);
        localStorage.setItem("LoginMessage", "true");

        // Navigate based on user type
        const userType = userVO?.userType;
        console.log("userTypeee", userType);
        if (userType === "SADMIN") {
          navigate("/new-entries");
        } else {
          navigate("/");
        }
        window.location.reload(true);
      }
    } catch (error) {
      console.error("Login API error:", error);
      const errorMsg =
        error?.response?.data?.paramObjectsMap?.errorMessage ||
        error?.response?.data?.message ||
        error?.message ||
        "Login failed. Please check your credentials.";

      setErrorMessage(errorMsg);
      setLoading(false);
      dispatch(stopLoading());
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleLoginSubmit(e);
  };

  const handleForgotPassword = () => {
    setShowForgotPassword(true);
  };

  const handleBackFromForgotPassword = () => {
    setShowForgotPassword(false);
  };

  // Add this at the beginning of your AuthForm component
  if (showForgotPassword) {
    return <ForgotPassword onBackToLogin={handleBackFromForgotPassword} />;
  }

  return (
    <div className="min-h-screen flex">
      {/* Left: Form Section */}
      <div className="flex-1 flex flex-col justify-center py-12 px-6 lg:px-20 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="mx-auto w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div className="text-left">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  FMS
                </h1>
                <p className="text-xs text-gray-400">
                  Freight Management System
                </p>
              </div>
            </div>

            <h2 className="text-xl font-semibold text-white mb-2">
              Welcome Back
            </h2>
            <p className="text-sm text-gray-400">
              Sign in to your freight management account
            </p>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 text-red-200 rounded-lg text-sm backdrop-blur-sm">
              {errorMessage}
            </div>
          )}

          {/* Main Auth Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Username/Login ID */}
            <div className="relative">
              <User className="absolute left-3 top-3.5 text-gray-400 h-5 w-5" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="UserName"
                required
                className="w-full pl-10 pr-3 py-3.5 border border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-800/50 backdrop-blur-sm text-white placeholder-gray-400 border-gray-600 focus:border-blue-500 transition-all"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-gray-400 h-5 w-5" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full pl-10 pr-10 py-3.5 border border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-800/50 backdrop-blur-sm text-white placeholder-gray-400 border-gray-600 focus:border-blue-500 transition-all"
              />
              <button
                type="button"
                className="absolute right-3 top-3 text-gray-400 hover:text-gray-300 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Forgot Password */}
            <div className="text-right mb-3">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                Forgot your password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full flex justify-center items-center py-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-105 transition-transform duration-200"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Logging in...
                </div>
              ) : (
                "Login"
              )}
            </button>

            {/* ✅ NEW: Public Enquiry Access (no login required) */}
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600/50"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-transparent text-gray-400">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/enquiry")}
              className="w-full flex justify-center items-center gap-2 py-3.5 text-sm font-semibold text-white rounded-xl border border-gray-600 bg-gray-800/50 hover:bg-gray-700/50 backdrop-blur-sm transition-all duration-200"
            >
              <ClipboardList className="h-4 w-4" />
              Continue to Enquiry
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-400">
            <div className="flex items-center justify-center gap-2 text-xs mb-4">
              <Shield className="h-4 w-4" />
              <span>Your freight operations are securely protected</span>
            </div>
            <p className="text-xs">
              © 2025 Why Digit System Private Limited · Made with ❤️ in India
            </p>
          </div>
        </div>
      </div>

      {/* Right: Animation Section */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-slate-900 via-blue-900 to-purple-900 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="starsec"></div>
          <div className="starthird"></div>
          <div className="starfourth"></div>
          <div className="starfifth"></div>
        </div>

        <div className="flex-1 flex items-center justify-center p-2 relative z-10">
          <div className="max-w-md w-full -mt-6">
            <div className="text-center mb-4">
              <div className="w-40 h-40 mx-auto flex items-center justify-center">
                <img
                  src={eFitLogo}
                  alt="EFIT Logo"
                  className="w-full h-full object-contain"
                />
              </div>

              <h3 className="text-xl font-bold text-white mb-4 leading-tight">
                Simplify Your
                <span className="block bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  Freight Management
                </span>
              </h3>

              <p className="text-blue-100/80 text-sm leading-relaxed">
                Manage freight bookings, shipment tracking, transportation,
                delivery operations and logistics reports from a single
                platform.
              </p>
            </div>
            <div className="space-y-3">
              {/* Freight Booking */}
              <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300 group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <svg
                      className="w-5 h-5 shrink-0 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 7h18M5 7l2-3h10l2 3M5 7v12h14V7M9 11h6M9 15h6"
                      />
                    </svg>
                  </div>

                  <div className="text-left">
                    <h4 className="text-white font-semibold text-base">
                      Freight Booking & Planning
                    </h4>
                    <p className="text-blue-100/80 text-xs">
                      Freight Orders, Booking & Shipment Planning
                    </p>
                  </div>
                </div>
              </div>

              {/* Shipment Tracking */}
              <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300 group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <svg
                      className="w-5 h-5 shrink-0 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"
                      />
                      <circle cx="12" cy="9" r="2.5" strokeWidth={2} />
                    </svg>
                  </div>

                  <div className="text-left">
                    <h4 className="text-white font-semibold text-base">
                      Shipment Tracking
                    </h4>
                    <p className="text-blue-100/80 text-xs">
                      Track Shipment Status & Delivery Progress
                    </p>
                  </div>
                </div>
              </div>

              {/* Transportation Management */}
              <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300 group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <svg
                      className="w-5 h-5 shrink-0 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 7h11v11H3zM14 11h4l3 4v3h-7z"
                      />
                      <circle cx="7.5" cy="19" r="2" strokeWidth={2} />
                      <circle cx="17.5" cy="19" r="2" strokeWidth={2} />
                    </svg>
                  </div>

                  <div className="text-left">
                    <h4 className="text-white font-semibold text-base">
                      Transportation Management
                    </h4>
                    <p className="text-blue-100/80 text-xs">
                      Vehicle Coordination, Routes & Deliveries
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add the star animation styles */}
      <style jsx>{`
        .starsec,
        .starthird,
        .starfourth,
        .starfifth {
          position: absolute;
          width: 3px;
          height: 3px;
          background: transparent;
          animation: animStar 150s linear infinite;
        }

        .starthird {
          animation-duration: 100s;
        }
        .starfourth {
          animation-duration: 50s;
        }
        .starfifth {
          animation-duration: 80s;
        }

        @keyframes animStar {
          0% {
            transform: translateY(0px);
          }
          100% {
            transform: translateY(-2000px);
          }
        }

        /* Add the star patterns from your original CSS */
        .starsec {
          box-shadow:
            571px 173px #00bcd4,
            1732px 143px #00bcd4,
            1745px 454px #ff5722,
            234px 784px #00bcd4,
            1793px 1123px #ff9800,
            1076px 504px #03a9f4,
            633px 601px #ff5722,
            350px 630px #ffeb3b,
            1164px 782px #00bcd4,
            76px 690px #3f51b5,
            1825px 701px #cddc39,
            1646px 578px #ffeb3b;
        }

        .starthird {
          box-shadow:
            544px 293px #2196f3,
            445px 1061px #673ab7,
            928px 47px #00bcd4,
            168px 1410px #8bc34a,
            777px 782px #9c27b0,
            1235px 1941px #9c27b0;
        }

        .starfourth {
          box-shadow:
            104px 1690px #8bc34a,
            1167px 1338px #e91e63,
            345px 1652px #009688,
            1682px 1196px #f44336,
            1995px 494px #8bc34a,
            428px 798px #ff5722;
        }

        .starfifth {
          box-shadow:
            340px 1623px #f44336,
            605px 349px #9c27b0,
            1339px 1344px #673ab7,
            1102px 1745px #3f51b5,
            1592px 1676px #2196f3,
            419px 1024px #ff9800;
        }
      `}</style>
    </div>
  );
};

export default AuthForm;
