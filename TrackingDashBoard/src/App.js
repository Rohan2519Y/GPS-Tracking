// import ProductInterface from "./component/ProductInterface"
// import DisplayAll from "./component/DisplayAll";
// import CompanyInterface from "./component/CompanyInterface";
// import DisplayAllCompany from "./component/DisplayAllCompany"
// import { BrowserRouter as Router,Routes,Route } from "react-router";

// function App() {
//   return (
//     <div className="App">
//       <Router>
//         <Routes>
//           <Route element={<ProductInterface/>} path="/productinterface"/>
//           <Route element={<CompanyInterface/>} path="/companyinterface"/>
//           <Route element={<DisplayAll/>} path="/displayall"/>
//           <Route element={<DisplayAllCompany/>} path="/displayallcompany"/>
//         </Routes>
//       </Router>
//     </div>
//   );
// }

// export default App;


import LocationDashboard from './Dashboard';

function App() {
  return (
    <div className="App">
      <LocationDashboard />
    </div>
  );
}

export default App