import { Button, Grid, TextField } from "@mui/material"
import { useState } from "react"
import { useDispatch } from "react-redux"
import { useNavigate } from "react-router"
import Swal from "sweetalert2"
export default function ProductInterface() {

    const navigate=useNavigate()
    const [productId,setProductId]=useState('')
    const [productName,setProductName]=useState('')
    const [productRate,setProductRate]=useState('')
    const [productPicture,setProductPicture]=useState('logo192.png')
    var dispatch=useDispatch()

    const handleSubmit=()=>{
        Swal.fire({
                    icon: 'success',
                    title: 'Product Added',
                    text: 'Your product was successfully added!',
                    toast:'true'
                  });
        var body={productId,productName,productRate,productPicture}
        dispatch({type:'ADD_PRODUCT',payload:[productId,body]})
    }
    const handleDisplay=()=>{
        navigate('/displayall')
    }

    return (
        <div style={{ width: '100vw', height: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex' }}>
            <div style={{ width: '40vw', height: 'auto', alignItems: 'center', justifyContent: 'center', display: 'flex',padding:10,background:'#bdc3c7' }}>
                <Grid container spacing={2}>
                    <Grid size={12} >
                        <TextField fullWidth onChange={(e)=>setProductId(e.target.value)} label="Product Id" variant="outlined">Product Id</TextField>
                    </Grid>
                    <Grid size={12} >
                        <TextField fullWidth onChange={(e)=>setProductName(e.target.value)} label="Product Name" variant="outlined">Product Name</TextField>
                    </Grid>
                    <Grid size={12}>
                        <TextField fullWidth onChange={(e)=>setProductRate(e.target.value)} label="Product Rate" variant="outlined">Product Rate</TextField>
                    </Grid>
                    <Grid size={4} >
                        <img src={productPicture} width={60} />
                    </Grid>
                    <Grid size={8}  >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 60, flexDirection: 'column' }}>
                            <Button fullWidth component="label" variant="outlined">
                                Upload Image
                                <input onChange={(e) => setProductPicture(URL.createObjectURL(e.target.files[0]))} type="file" accept="image/*" hidden multiple />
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