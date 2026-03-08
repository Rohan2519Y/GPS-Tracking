import { useState } from "react";
import { Button, Grid, TextField } from "@mui/material"
import { useDispatch, useSelector } from "react-redux";
import MaterialTable from "@material-table/core";
import { useNavigate } from "react-router";
import { Dialog, DialogContent, DialogActions, DialogTitle } from "@mui/material";
import Swal from "sweetalert2";
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateField } from '@mui/x-date-pickers/DateField';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
export default function DisplayAllCompany() {
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const [dialogState, setDialogState] = useState('')
    const [companyId, setCompanyId] = useState('')
    const [companyName, setCompanyName] = useState('')
    const [date, setDate] = useState('')
    const [nav, setNav] = useState('')
    const [dialogTitle, setDialogTitle] = useState('');
    const [companyPicture, setCompanyPicture] = useState('logo192.png')
    var dispatch = useDispatch()
    var company = useSelector((state) => state.company)
    var companyList = Object.values(company)

    const showCompanyDialog = () => {
        return (
            <Dialog open={open}>
                <DialogTitle>{dialogTitle}</DialogTitle>
                <DialogContent>
                    {dialogState === 'data' ? showCompanyForm() : pictureForm()}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Close</Button>
                </DialogActions>
            </Dialog>
        )
    }
    const handleOpenDialog = (rowData, state) => {
        setDialogTitle(state === 'data' ? 'Update Company' : 'Update Picture');
        setDialogState(state)
        setCompanyId(rowData.companyId)
        setCompanyName(rowData.companyName)
        setDate(rowData.date)
        setNav(rowData.nav)
        setCompanyPicture(rowData.companyPicture)
        setOpen(true)
    }
    const handleCloseDialog = () => {
        setOpen(false)
    }
    const handleReset=()=>{
        setCompanyId('')
        setCompanyName('')
        setDate('')
        setNav('')
        setCompanyPicture('')
    }
    const handleSubmit = () => {
        Swal.fire({
            icon: 'success',
            title: 'Company Added',
            text: 'Your company was successfully updated!',
            toast: 'true'
        });
        var body = { companyId, companyName, date, nav,companyPicture }
        dispatch({ type: 'ADD_COMPANY', payload: [companyId, body] })
        handleCloseDialog()
        
    }
    const handlePictureSubmit = () => {
        Swal.fire({
            icon: 'success',
            title: 'Company Picture Updated',
            text: 'Your Product Image was successfully updated!',
            toast: true

        });
        var body = { companyId, companyName, date, nav, companyPicture };
        dispatch({ type: 'ADD_COMPANY', payload: [companyId, body] });
    }
    const handleDelete = () => {
        Swal.fire({
            icon: 'success',
            title: 'Company Deleted',
            text: 'Your company was successfully deleted!',
            toast: 'true'
        });
        dispatch({ type: 'DELETE_COMPANY', payload: [companyId] })
        handleCloseDialog()
    }
    const showCompanyForm = () => {
        return (
            <Grid container spacing={2}>
                <Grid size={12} >
                    <TextField fullWidth value={companyId} onChange={(e) => setCompanyId(e.target.value)} label="Company Id" variant="outlined">Company Id</TextField>
                </Grid>
                <Grid size={12} >
                    <TextField fullWidth value={companyName} onChange={(e) => setCompanyName(e.target.value)} label="Company Name" variant="outlined">Company Name</TextField>
                </Grid>
                <Grid size={12}>
                    <LocalizationProvider fullWidth dateAdapter={AdapterDayjs}>
                        <DemoContainer components={['DatePicker']}>
                            <DatePicker value={date} onChange={(e) => { setDate(e) }} label="Date" slotProps={{ textField: { fullWidth: true }, }} />
                        </DemoContainer>
                    </LocalizationProvider>
                </Grid >
                <Grid size={12}>
                    <TextField fullWidth value={nav} onChange={(e) => setNav(e.target.value)} label="NAV" variant="outlined">NAV</TextField>
                </Grid>
                <Grid size={6}>
                    <Button fullWidth onClick={handleSubmit} variant="outlined">Save</Button>
                </Grid>
                <Grid size={6}>
                    <Button fullWidth onClick={handleDelete} variant="outlined">Delete</Button>
                </Grid>
            </Grid >
        )
    }
    const pictureForm = () => {
        return (
            <div style={{ height: 'auto', width: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Grid container spacing={2}>
                    <Grid size={4} >
                        <img src={companyPicture} width={60} />
                    </Grid>
                    <Grid size={8}  >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 60, flexDirection: 'column' }}>
                            <Button fullWidth component="label" variant="outlined">
                                Upload Image
                                <input onChange={(e) => setCompanyPicture(URL.createObjectURL(e.target.files[0]))} type="file" accept="image/*" hidden multiple />
                            </Button>
                        </div>
                    </Grid>
                    <Grid size={12}>
                        <Button fullWidth onClick={handlePictureSubmit} variant="outlined">Save</Button>
                    </Grid>
                </Grid>
            </div>
        )
    }
    function showCompany() {
        return (
            <MaterialTable
                title="List of Products"
                columns={[
                    { title: 'ID', field: 'companyId' },
                    { title: 'Name', field: 'companyName' },
                    { title: 'Date', render: (rowData) => rowData.date.format("YYYY-MM-DD")  },
                    { title: 'NAV', field: 'nav' },
                    { title: 'Picture', render: (rowData) => <div style={{ cursor: 'pointer' }} onClick={() => handleOpenDialog(rowData, 'companyPicture')}><img width={30} src={`${rowData.companyPicture}`} /></div> }
                ]}
                data={companyList}
                actions={[
                    {
                        icon: 'edit',
                        tooltip: 'Edit User',
                        onClick: (event, rowData) => handleOpenDialog(rowData, 'data')
                    },
                    {
                        icon: 'add',
                        tooltip: 'Add Company',
                        isFreeAction: true,
                        onClick: (event) => navigate("/companyinterface")
                    }
                ]}
            />
        )
    }
    return (
        <div style={{ width: '100vw', height: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex' }}>
            <div style={{ width: 'auto', height: 'auto', alignItems: 'center', justifyContent: 'center', display: 'flex', padding: 10, background: '#bdc3c7' }}>
                {showCompany()}
            </div>
            {showCompanyDialog()}
        </div>
    )
}