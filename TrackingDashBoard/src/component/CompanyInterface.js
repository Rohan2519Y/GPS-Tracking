import { Button, Grid, TextField } from "@mui/material"
import { useState } from "react"
import { useDispatch } from "react-redux"
import { useNavigate } from "react-router"
import Swal from "sweetalert2"
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateField } from '@mui/x-date-pickers/DateField';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

export default function CompanyInterface() {

    const navigate = useNavigate()
    const [companyId, setCompanyId] = useState('')
    const [companyName, setCompanyName] = useState('')
    const [date, setDate] = useState(null)
    const [nav, setNav] = useState('')
    const [companyPicture, setCompanyPicture] = useState('logo192.png')
    var dispatch = useDispatch()
    const handleReset=()=>{
        setCompanyId('')
        setCompanyName('')
        setDate(null)
        setNav('')
        setCompanyPicture('logo192.png')
    }
    const handleSubmit = () => {
        Swal.fire({
            icon: 'success',
            title: 'Company Added',
            text: 'Your Company was successfully added!',
            toast: 'true'
        });
        
        var body = { companyId, companyName, date, nav, companyPicture }
        dispatch({ type: 'ADD_COMPANY', payload: [companyId, body] })
        handleReset()
    }
    const handleDisplay = () => {
        navigate('/displayallcompany')
    }

    return (
        <div style={{ width: '100vw', height: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex' }}>
            <div style={{ width: '40vw', height: 'auto', alignItems: 'center', justifyContent: 'center', display: 'flex', padding: 10, background: '#bdc3c7' }}>
                <Grid container spacing={2}>
                    <Grid size={12} >
                        <TextField fullWidth value={companyId} onChange={(e) => setCompanyId(e.target.value)} label="Company Id" variant="outlined">Company Id</TextField>
                    </Grid>
                    <Grid size={12} >
                        <TextField fullWidth value={companyName} onChange={(e) => setCompanyName(e.target.value)} label="Company Name" variant="outlined">Company Name</TextField>
                    </Grid>
                    <Grid size={12}>
                        <LocalizationProvider fullWidth dateAdapter={AdapterDayjs}>
                            <DemoContainer  components={['DatePicker']}>
                                <DatePicker value={date} onChange={(e) => {setDate(e)}} label="Date" slotProps={{ textField: { fullWidth: true }, }} />
                            </DemoContainer>
                        </LocalizationProvider>
                    </Grid>
                    <Grid size={12}>
                        <TextField value={nav} fullWidth onChange={(e) => setNav(e.target.value)} label="NAV" variant="outlined">NAV</TextField>
                    </Grid>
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
                    <Grid size={6}>
                        <Button fullWidth onClick={handleSubmit} variant="outlined">Save</Button>
                    </Grid>
                    <Grid size={6}>
                        <Button fullWidth onClick={handleDisplay} variant="outlined">Display All</Button>
                    </Grid>
                </Grid>
            </div>
        </div>
    )
}